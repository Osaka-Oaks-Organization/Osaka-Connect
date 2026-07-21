import { useState, useEffect } from 'react';
import { 
  getLastMora, 
  getFirstMora, 
  canChain, 
  isValidShiritoriWord,
  katakanaToHiragana,
  hiraganaToKatakana,
  countMora,
  hasHiragana,
  hasKatakana,
  hasKanji
} from '../services/kana';
import { createLogger, ErrorTracking } from '../services/logger';

const logger = createLogger('TestSalvagedUtils', { 
  level: 'debug',
  enableConsole: true 
});

export default function TestSalvagedUtils() {
  const [testResults, setTestResults] = useState<Array<{ name: string; passed: boolean; details: string }>>([]);
  const [errorStats, setErrorStats] = useState<any>(null);

  useEffect(() => {
    runTests();
  }, []);

  const runTests = () => {
    const results: Array<{ name: string; passed: boolean; details: string }> = [];

    // Test 1: Kana - getLastMora
    try {
      const lastMora = getLastMora('さくら');
      results.push({
        name: 'getLastMora("さくら")',
        passed: lastMora === 'ら',
        details: `Expected: ら, Got: ${lastMora}`
      });
      logger.info('Test 1 passed', { test: 'getLastMora', result: lastMora });
    } catch (e) {
      results.push({ name: 'getLastMora', passed: false, details: String(e) });
      logger.error('Test 1 failed', e as Error);
    }

    // Test 2: Kana - getFirstMora
    try {
      const firstMora = getFirstMora('りんご');
      results.push({
        name: 'getFirstMora("りんご")',
        passed: firstMora === 'り',
        details: `Expected: り, Got: ${firstMora}`
      });
      logger.info('Test 2 passed', { test: 'getFirstMora', result: firstMora });
    } catch (e) {
      results.push({ name: 'getFirstMora', passed: false, details: String(e) });
      logger.error('Test 2 failed', e as Error);
    }

    // Test 3: Shiritori validation - valid word
    try {
      const isValid = isValidShiritoriWord('さくら');
      results.push({
        name: 'isValidShiritoriWord("さくら")',
        passed: isValid === true,
        details: `Expected: true, Got: ${isValid}`
      });
    } catch (e) {
      results.push({ name: 'isValidShiritoriWord - valid', passed: false, details: String(e) });
    }

    // Test 4: Shiritori validation - invalid word (ends with ん)
    try {
      const isValid = isValidShiritoriWord('みかん');
      results.push({
        name: 'isValidShiritoriWord("みかん")',
        passed: isValid === false,
        details: `Expected: false (ends with ん), Got: ${isValid}`
      });
    } catch (e) {
      results.push({ name: 'isValidShiritoriWord - invalid', passed: false, details: String(e) });
    }

    // Test 5: Word chaining - valid chain
    try {
      const canChainWords = canChain('さくら', 'らっこ');
      results.push({
        name: 'canChain("さくら", "らっこ")',
        passed: canChainWords === true,
        details: `Expected: true, Got: ${canChainWords}`
      });
    } catch (e) {
      results.push({ name: 'canChain - valid', passed: false, details: String(e) });
    }

    // Test 6: Word chaining - invalid chain
    try {
      const canChainWords = canChain('さくら', 'かめ');
      results.push({
        name: 'canChain("さくら", "かめ")',
        passed: canChainWords === false,
        details: `Expected: false (ら ≠ か), Got: ${canChainWords}`
      });
    } catch (e) {
      results.push({ name: 'canChain - invalid', passed: false, details: String(e) });
    }

    // Test 7: Katakana to Hiragana
    try {
      const converted = katakanaToHiragana('サクラ');
      results.push({
        name: 'katakanaToHiragana("サクラ")',
        passed: converted === 'さくら',
        details: `Expected: さくら, Got: ${converted}`
      });
    } catch (e) {
      results.push({ name: 'katakanaToHiragana', passed: false, details: String(e) });
    }

    // Test 8: Hiragana to Katakana
    try {
      const converted = hiraganaToKatakana('さくら');
      results.push({
        name: 'hiraganaToKatakana("さくら")',
        passed: converted === 'サクラ',
        details: `Expected: サクラ, Got: ${converted}`
      });
    } catch (e) {
      results.push({ name: 'hiraganaToKatakana', passed: false, details: String(e) });
    }

    // Test 9: Count Mora
    try {
      const moraCount = countMora('さくら');
      results.push({
        name: 'countMora("さくら")',
        passed: moraCount === 3,
        details: `Expected: 3 (sa-ku-ra), Got: ${moraCount}`
      });
    } catch (e) {
      results.push({ name: 'countMora', passed: false, details: String(e) });
    }

    // Test 10: Script detection
    try {
      const hasH = hasHiragana('こんにちは');
      const hasK = hasKatakana('カタカナ');
      const hasKj = hasKanji('日本語');
      results.push({
        name: 'Script detection (hasHiragana/hasKatakana/hasKanji)',
        passed: hasH && hasK && hasKj,
        details: `Hiragana: ${hasH}, Katakana: ${hasK}, Kanji: ${hasKj}`
      });
    } catch (e) {
      results.push({ name: 'Script detection', passed: false, details: String(e) });
    }

    // Test 11: Logger functionality
    try {
      logger.info('Logger test info message');
      logger.warn('Logger test warning', { testData: 'sample' });
      logger.debug('Logger test debug');
      
      const logs = logger.getLogs();
      results.push({
        name: 'Logger - log collection',
        passed: logs.length >= 3,
        details: `Collected ${logs.length} log entries`
      });
    } catch (e) {
      results.push({ name: 'Logger', passed: false, details: String(e) });
    }

    // Test 12: Logger error persistence
    try {
      logger.error('Test error for persistence', { errorCode: 'TEST_001' });
      
      // Give it a moment to persist
      setTimeout(() => {
        const stats = ErrorTracking.getErrorStats();
        setErrorStats(stats);
        
        results.push({
          name: 'Logger - error persistence',
          passed: Object.keys(stats).length > 0,
          details: `Found ${Object.keys(stats).length} module(s) with errors`
        });
        
        setTestResults([...results]);
      }, 100);
      
      return;
    } catch (e) {
      results.push({ name: 'Logger error persistence', passed: false, details: String(e) });
    }

    setTestResults(results);
  };

  const passedCount = testResults.filter(r => r.passed).length;
  const totalCount = testResults.length;
  const allPassed = passedCount === totalCount && totalCount > 0;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            🧪 Salvaged Utilities Test Suite
          </h1>
          <p className="text-gray-600 mb-6">
            Testing kana utilities and logger system salvaged from archived code
          </p>

          {/* Summary */}
          <div className={`p-4 rounded-lg mb-6 ${
            allPassed ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">
                  {allPassed ? '✅ All Tests Passed' : '⚠️ Some Tests Failed'}
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  {passedCount} / {totalCount} tests passing
                </p>
              </div>
              <div className="text-4xl font-bold text-gray-800">
                {totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0}%
              </div>
            </div>
          </div>

          {/* Test Results */}
          <div className="space-y-3">
            {testResults.map((result, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-lg border ${
                  result.passed
                    ? 'bg-green-50 border-green-200'
                    : 'bg-red-50 border-red-200'
                }`}
              >
                <div className="flex items-start">
                  <span className="text-2xl mr-3">
                    {result.passed ? '✅' : '❌'}
                  </span>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">
                      {result.name}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {result.details}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Error Stats */}
          {errorStats && (
            <div className="mt-8 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <h3 className="font-semibold text-gray-900 mb-2">
                📊 Error Tracking Statistics
              </h3>
              <pre className="text-xs text-gray-700 overflow-auto">
                {JSON.stringify(errorStats, null, 2)}
              </pre>
            </div>
          )}

          {/* Actions */}
          <div className="mt-8 flex gap-4">
            <button
              onClick={runTests}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              🔄 Run Tests Again
            </button>
            <button
              onClick={() => {
                ErrorTracking.clearAll();
                logger.clearLogs();
                alert('Cleared all logs and error tracking data');
              }}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
            >
              🗑️ Clear Logs
            </button>
          </div>

          {/* Source Info */}
          <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-blue-900 mb-2">
              📦 Salvaged Code Sources
            </h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• <code>kana.ts</code> - From archived/src-main/domain/kana/</li>
              <li>• <code>logger.ts</code> - From archived/packages-backup/shared/src/logger/</li>
              <li>• Total: 608 lines of production-ready code</li>
              <li>• Zero new dependencies added</li>
              <li>• Zero new folders created</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
