const { expect } = require('chai');
const hre = require('hardhat');

// CECHO-2665 / CECHO-3032: a private key committed to this public repo is
// publicly known and must never be configured as a live signer on any
// non-local network.
describe('hardhat config accounts (CECHO-2665, CECHO-3032)', function () {
  it('no non-local network configures a committed public key as a signer', function () {
    // Hardhat normalizes account entries to 0x-prefixed lowercase hex, so
    // compare normalized on both sides.
    const normalizePrivateKey = (key) =>
      typeof key === 'string' ? key.toLowerCase().replace(/^0x/, '') : key;
    // Every key that has ever been committed to this repo's config.
    const COMMITTED_PUBLIC_KEYS = [
      // PLACEHOLDER_KEY, removed in CECHO-2665
      'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      // CI_FALLBACK_PRIVATE_KEY, removed in CECHO-3032
      '1111111111111111111111111111111111111111111111111111111111111111'
    ];
    for (const [name, network] of Object.entries(hre.config.networks)) {
      if (name === 'hardhat') {
        continue;
      }
      const accounts = network.accounts ?? [];
      for (const key of accounts) {
        expect(
          normalizePrivateKey(key),
          `network ${name} must not configure a public key`
        ).to.not.be.oneOf(COMMITTED_PUBLIC_KEYS);
      }
    }
  });
});
