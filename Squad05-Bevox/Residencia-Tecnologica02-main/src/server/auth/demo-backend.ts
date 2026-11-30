import "server-only";
import { createHmac, timingSafeEqual, randomBytes } from "node:crypto";
import { z } from "zod";
import { PERMISSOES_POR_PERFIL, USUARIOS_MOCK } from "@/lib/usuarios-mock";
import { unidadesOperacionaisDemo } from "@/data/mockData";
import { mesmaIdentidade } from "@/services/unitRules";
import { demoPasswordHash, verifyDemoPassword } from "@/server/auth/demo-credentials";
import { AuthError, isSessionToken, type AuthBackend, type ServerAccount } from "@/server/auth/core";

const recordSchema = z.object({ accountId: z.string().min(1), expiresAt: z.number().finite(), nonce: z.string().min(16), version: z.literal(1) });
export function createDemoBackend(secretOverride?: string): AuthBackend {
  function secret() {
    const value = secretOverride ?? process.env.BEVOX_SESSION_SECRET;
    if (!value || value.length < 32) throw new AuthError("AUTH_CONFIGURATION", 503, "Configure BEVOX_SESSION_SECRET no servidor com pelo menos 32 caracteres.");
    return value;
  }
  function account(id: string): ServerAccount | null {
    const passwordHash = demoPasswordHash(id);
    const user = USUARIOS_MOCK.find(item => item.id === id);
    if (!passwordHash || !user) return null;
    return { id: user.id, nome: user.nome, email: user.email.trim().toLowerCase(), perfil: user.perfil,
      unidade: user.unidade, unidadeId: user.unidadeId ?? unidadesOperacionaisDemo.find(unit => mesmaIdentidade(user.unidade, unit))?.id,
      status: user.status, cadastroPendente: user.cadastroPendente ?? false,
      permissoes: structuredClone(user.permissoes ?? PERMISSOES_POR_PERFIL[user.perfil]), passwordHash };
  }
  const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest();
  return {
    async findAccountByEmail(email) {
      const user = USUARIOS_MOCK.find(item => item.email.trim().toLowerCase() === email.trim().toLowerCase());
      return user ? account(user.id) : null;
    },
    async findAccountById(id) { return account(id); },
    async verifyPassword(password, hash) { return verifyDemoPassword(password, hash); },
    async createSession(accountId, expiresAt) {
      const user = account(accountId);
      if (!user || user.status !== "ativo" || user.cadastroPendente || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) throw new Error("Sessão demonstrativa não autorizada.");
      const payload = Buffer.from(JSON.stringify({ accountId, expiresAt, nonce: randomBytes(16).toString("hex"), version: 1 })).toString("base64url");
      return `${payload}.${sign(payload).toString("base64url")}`;
    },
    async readSession(token) {
      if (!isSessionToken(token)) return null;
      const parts = token.split(".");
      if (parts.length !== 2) return null;
      const expected = sign(parts[0]);
      const signature = Buffer.from(parts[1], "base64url");
      if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) return null;
      try {
        const result = recordSchema.safeParse(JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")));
        return result.success && result.data.expiresAt > Date.now() ? { accountId: result.data.accountId, expiresAt: result.data.expiresAt, revoked: false } : null;
      } catch { return null; }
    },
    // The Route Handler deletes the HttpOnly cookie. Copied tokens expire naturally.
    async revokeSession() {},
  };
}
