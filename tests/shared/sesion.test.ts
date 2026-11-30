import { describe, it, expect } from "vitest";
import { serializarSesion, verificarSesion } from "@/src/shared/auth/token";

// RNF-02: cookie de sesión firmada (HMAC) con expiración por inactividad.
describe("token de sesión (RNF-02)", () => {
  it("una sesión recién firmada se verifica y conserva el uid [EV-01]", () => {
    const token = serializarSesion({ uid: "usuario-1", iat: Date.now() });
    expect(verificarSesion(token)?.uid).toBe("usuario-1");
  });

  it("una firma manipulada se rechaza [EV-02]", () => {
    const token = serializarSesion({ uid: "usuario-1", iat: Date.now() });
    expect(verificarSesion(token + "x")).toBeNull();
  });

  it("un cuerpo sin firma se rechaza", () => {
    expect(verificarSesion("payloadsinfirma")).toBeNull();
  });

  it("una sesión inactiva más de 30 min se rechaza [EV-05]", () => {
    const vieja = serializarSesion({ uid: "usuario-1", iat: Date.now() - 31 * 60 * 1000 });
    expect(verificarSesion(vieja)).toBeNull();
  });
});
