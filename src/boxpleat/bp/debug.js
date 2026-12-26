// @ts-nocheck
'use strict';

/**
 * Port of BP core/utils/debug debugAssert.
 * BP only evaluates the check in DEBUG builds; this port always evaluates
 * and throws, so violated foolproof invariants fail loudly in tests.
 */
function debugAssert(check, message) {
  if (!check()) throw new Error(message);
}

module.exports = { debugAssert };