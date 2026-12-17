/**
 * Barrel for the shared composer framework used by the reddit / youtube /
 * threads adapters. The framework is split into access / surface / context /
 * draft modules so every source file stays under the size gate.
 */
export * from './composer-access';
export * from './composer-surface';
export * from './composer-context';
export * from './composer-draft';
