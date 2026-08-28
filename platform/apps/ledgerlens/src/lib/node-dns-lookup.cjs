'use strict';

const dns = require('node:dns');
const { promisify } = require('node:util');

let patched = false;

function patchNodeDnsLookup() {
  if (patched || typeof process === 'undefined' || !process.versions?.node) {
    return;
  }
  patched = true;
  dns.setDefaultResultOrder('ipv4first');

  const originalLookup = dns.lookup;

  function patchedLookup(hostname, options, callback) {
    let opts = options;
    let cb = callback;
    if (typeof options === 'function') {
      cb = options;
      opts = {};
    }
    if (!cb) {
      throw new TypeError('dns.lookup callback is required');
    }

    originalLookup(hostname, opts, (err, address, family) => {
      if (!err) {
        cb(err, address, family);
        return;
      }
      if (err.code !== 'ENOTFOUND' && err.code !== 'EAI_AGAIN') {
        cb(err, address, family);
        return;
      }

      const wantAll = Boolean(opts && typeof opts === 'object' && opts.all);
      dns.resolve4(hostname, (e4, ipv4) => {
        if (!e4 && ipv4?.length) {
          if (wantAll) {
            cb(
              null,
              ipv4.map((a) => ({ address: a, family: 4 }))
            );
          } else {
            cb(null, ipv4[0], 4);
          }
          return;
        }
        dns.resolve6(hostname, (e6, ipv6) => {
          if (!e6 && ipv6?.length) {
            if (wantAll) {
              cb(
                null,
                ipv6.map((a) => ({ address: a, family: 6 }))
              );
            } else {
              cb(null, ipv6[0], 6);
            }
            return;
          }
          cb(err, address, family);
        });
      });
    });
  }

  dns.lookup = patchedLookup;
  dns.promises.lookup = promisify(patchedLookup);
}

patchNodeDnsLookup();

module.exports = { patchNodeDnsLookup };
