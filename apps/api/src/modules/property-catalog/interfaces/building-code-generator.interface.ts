export const BUILDING_CODE_GENERATOR = Symbol("BUILDING_CODE_GENERATOR");
export interface BuildingCodeGeneratorPort {
  next(): string;
}
