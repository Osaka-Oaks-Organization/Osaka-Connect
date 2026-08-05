'use client';

import { AppShell } from '@/components/AppShell';
import Image from 'next/image';

export default function AboutPage() {
  return (
    <AppShell title="About Osaka Oaks">
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        {/* Company Overview Section */}
        <section style={{ marginBottom: 64 }}>
          <h2 style={{ 
            fontSize: 36, 
            fontWeight: 600, 
            color: 'var(--navy)', 
            marginBottom: 16 
          }}>
            Company Overview
          </h2>
          <p style={{ 
            fontSize: 18, 
            lineHeight: 1.6, 
            color: 'rgba(10, 24, 48, 0.8)',
            marginBottom: 24 
          }}>
            Learn about our veteran-led team, security clearances, bilingual capabilities, 
            and how we deliver mission-grade solutions for federal and enterprise clients.
          </p>
          
          {/* Video Player Placeholder */}
          <div style={{
            width: '100%',
            aspectRatio: '16/9',
            background: 'var(--navy)',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--gold)',
            fontSize: 18,
            fontWeight: 500,
          }}>
            Osaka Oaks Company Overview Video
            <br />
            <span style={{ fontSize: 14, opacity: 0.7 }}>(Video integration pending)</span>
          </div>
        </section>

        {/* Leadership Section */}
        <section>
          <h2 style={{ 
            fontSize: 36, 
            fontWeight: 600, 
            color: 'var(--navy)', 
            marginBottom: 32 
          }}>
            Leadership
          </h2>

          {/* CEO Profile Card */}
          <div style={{
            display: 'flex',
            gap: 48,
            padding: 48,
            background: 'linear-gradient(135deg, rgba(10, 24, 48, 0.03), rgba(200, 162, 74, 0.05))',
            border: '2px solid var(--gold)',
            borderRadius: 12,
            alignItems: 'center',
          }}>
            {/* Profile Image */}
            <div style={{
              width: 240,
              height: 240,
              borderRadius: '50%',
              background: 'var(--navy)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '4px solid var(--gold)',
              flexShrink: 0,
              position: 'relative',
              overflow: 'hidden',
            }}>
              <div style={{
                width: 120,
                height: 120,
                borderRadius: '50%',
                background: 'var(--gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 48,
                fontWeight: 700,
                color: 'var(--navy)',
              }}>
                JS
              </div>
            </div>

            {/* Profile Info */}
            <div style={{ flex: 1 }}>
              <h3 style={{
                fontSize: 32,
                fontWeight: 600,
                color: 'var(--navy)',
                marginBottom: 8,
              }}>
                Jarrel Spiller
              </h3>
              <div style={{
                fontSize: 16,
                fontWeight: 600,
                color: 'var(--gold)',
                letterSpacing: '0.3em',
                textTransform: 'uppercase',
                marginBottom: 20,
              }}>
                CEO & Chief Technical Officer
              </div>
              <div style={{
                fontSize: 16,
                lineHeight: 1.6,
                color: 'rgba(10, 24, 48, 0.7)',
                marginBottom: 16,
              }}>
                Founder · U.S. Marine Corps Veteran
              </div>
              
              {/* Credentials */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                marginTop: 24,
              }}>
                <div style={{
                  padding: '12px 20px',
                  background: 'rgba(200, 162, 74, 0.1)',
                  borderLeft: '4px solid var(--gold)',
                  fontSize: 14,
                  fontFamily: 'ui-monospace, monospace',
                }}>
                  <strong>UEI:</strong> MUGPMK51DFB4
                </div>
                <div style={{
                  padding: '12px 20px',
                  background: 'rgba(200, 162, 74, 0.1)',
                  borderLeft: '4px solid var(--gold)',
                  fontSize: 14,
                  fontFamily: 'ui-monospace, monospace',
                }}>
                  <strong>CAGE:</strong> 11WZ2
                </div>
                <div style={{
                  padding: '12px 20px',
                  background: 'rgba(200, 162, 74, 0.1)',
                  borderLeft: '4px solid var(--gold)',
                  fontSize: 14,
                  fontFamily: 'ui-monospace, monospace',
                }}>
                  <strong>SAM.gov:</strong> Active Registration
                </div>
              </div>

              {/* Contact */}
              <div style={{
                marginTop: 24,
                display: 'flex',
                gap: 24,
                fontSize: 14,
                color: 'var(--navy)',
              }}>
                <a 
                  href="mailto:jarrel.spiller@osakaoaks.org"
                  style={{ color: 'var(--gold)', textDecoration: 'none' }}
                >
                  jarrel.spiller@osakaoaks.org
                </a>
                <span style={{ opacity: 0.5 }}>|</span>
                <span>(832) 847-5186</span>
                <span style={{ opacity: 0.5 }}>|</span>
                <span>Austin, Texas</span>
              </div>
            </div>
          </div>
        </section>

        {/* Mission Section */}
        <section style={{ marginTop: 64 }}>
          <div style={{
            padding: 48,
            background: 'var(--navy)',
            color: 'var(--paper)',
            borderRadius: 12,
            textAlign: 'center',
          }}>
            <div style={{
              fontSize: 18,
              fontWeight: 600,
              color: 'var(--gold)',
              letterSpacing: '0.3em',
              textTransform: 'uppercase',
              marginBottom: 16,
            }}>
              Service-Disabled Veteran-Owned Small Business
            </div>
            <h3 style={{
              fontSize: 28,
              fontWeight: 600,
              marginBottom: 16,
            }}>
              Veteran-Led · Security-Cleared · Globally Connected
            </h3>
            <p style={{
              fontSize: 16,
              lineHeight: 1.6,
              opacity: 0.8,
              maxWidth: 800,
              margin: '0 auto',
            }}>
              Osaka Oaks brings cybersecurity expertise and practical Business English, 
              in one trusted partner. Bridging Japan and the United States with services you can trust.
            </p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
