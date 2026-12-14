export const PROPERTY_CODE_GENERATOR = Symbol("PROPERTY_CODE_GENERATOR");
export interface PropertyCodeGeneratorPort {
  next(): string;
}
