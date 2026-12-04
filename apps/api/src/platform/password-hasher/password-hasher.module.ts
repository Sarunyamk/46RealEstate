import { Module } from "@nestjs/common";
import { Argon2idPasswordHasher } from "./adapters/argon2id-password-hasher.js";
import { PASSWORD_HASHER } from "./interfaces/password-hasher.interface.js";

@Module({
  providers: [{ provide: PASSWORD_HASHER, useClass: Argon2idPasswordHasher }],
  exports: [PASSWORD_HASHER],
})
export class PasswordHasherModule {}
