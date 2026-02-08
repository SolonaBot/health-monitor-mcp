import { describe, beforeEach, it, expect } from '@jest/globals';
import { getConfig, resetConfig, configEmitter, updateConfig } from './config';
import { Config } from './interfaces/config';

describe('Config', () => {
  beforeEach(() => {
    resetConfig();
  });

  it('should provide default configuration', () => {
    const config = getConfig();
    expect(config.monitoring).toBeDefined();
    expect(config.notifications).toBeDefined();
    expect(config.services).toBeDefined();
  });

  it('should allow updating configuration', () => {
    const newInterval = 60000;
    updateConfig('monitoring', 'interval', newInterval);
    
    const config = getConfig();
    expect(config.monitoring.interval).toBe(newInterval);
  });

  it('should emit reset event when config is reset', (done) => {
    configEmitter.once('reset', () => {
      done();
    });
    resetConfig();
  });

  it('should maintain config immutability', () => {
    const config1 = getConfig();
    const config2 = getConfig();

    expect(config1).not.toBe(config2);
    expect(config1).toEqual(config2);
  });

  it('should not modify original config when returned config is modified', () => {
    const config = getConfig();
    const originalInterval = config.monitoring.interval;

    config.monitoring.interval = 123456;
    const newConfig = getConfig();

    expect(newConfig.monitoring.interval).toBe(originalInterval);
  });
});