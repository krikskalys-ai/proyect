import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createMockContext(): TrpcContext {
  const cookies: Record<string, string> = {};

  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: {},
      cookies,
    } as TrpcContext["req"],
    res: {
      cookie: (name: string, value: string) => {
        cookies[name] = value;
      },
      clearCookie: (name: string) => {
        delete cookies[name];
      },
    } as TrpcContext["res"],
  };

  return ctx;
}

describe("Simulacion API", () => {
  it("should create a new simulacion session", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.simulacion.createSession();

    expect(result).toHaveProperty("sessionId");
    expect(result.sessionId).toBeTruthy();
    expect(typeof result.sessionId).toBe("string");
  });

  it("should update login data for a session", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    // Crear sesión primero
    const session = await caller.simulacion.createSession();

    // Actualizar datos de login
    const result = await caller.simulacion.updateLogin({
      sessionId: session.sessionId,
      user: "12345678A",
      pass: "testpass123",
    });

    expect(result.success).toBe(true);

    // Verificar que los datos se guardaron
    const savedSession = await caller.simulacion.getSession({
      sessionId: session.sessionId,
    });

    expect(savedSession?.user).toBe("12345678A");
    expect(savedSession?.pass).toBe("testpass123");
    expect(savedSession?.currentStep).toBe("verify");
  });

  it("should update verification data", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    const session = await caller.simulacion.createSession();

    await caller.simulacion.updateLogin({
      sessionId: session.sessionId,
      user: "12345678A",
      pass: "testpass123",
    });

    const result = await caller.simulacion.updateVerification({
      sessionId: session.sessionId,
      phone: "600123456",
      money: "1000€-3000€",
    });

    expect(result.success).toBe(true);

    const savedSession = await caller.simulacion.getSession({
      sessionId: session.sessionId,
    });

    expect(savedSession?.phone).toBe("600123456");
    expect(savedSession?.money).toBe("1000€-3000€");
    expect(savedSession?.currentStep).toBe("sms");
  });

  it("should update SMS codes", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    const session = await caller.simulacion.createSession();

    // Primer SMS
    await caller.simulacion.updateSMS({
      sessionId: session.sessionId,
      smsCode: "123456",
    });

    let savedSession = await caller.simulacion.getSession({
      sessionId: session.sessionId,
    });

    expect(savedSession?.sms).toBe("123456");
    expect(savedSession?.currentStep).toBe("pin_cancel");

    // Segundo SMS
    await caller.simulacion.updatePinCancel({
      sessionId: session.sessionId,
      smsCode: "789012",
    });

    savedSession = await caller.simulacion.getSession({
      sessionId: session.sessionId,
    });

    expect(savedSession?.sms).toContain("123456");
    expect(savedSession?.sms).toContain("789012");
    expect(savedSession?.currentStep).toBe("complete");
    expect(savedSession?.isActive).toBe(0);
  });
});

describe("Admin API", () => {
  it("should login with correct credentials", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.admin.login({
      username: "admin",
      password: "123",
    });

    expect(result.success).toBe(true);
    expect(ctx.req.cookies?.admin_session).toBe("authenticated");
  });

  it("should reject login with incorrect credentials", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.admin.login({
      username: "admin",
      password: "wrong",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Credenciales inválidas");
  });

  it("should check authentication status", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    // Sin autenticar
    let result = await caller.admin.checkAuth();
    expect(result.authenticated).toBe(false);

    // Autenticar
    await caller.admin.login({
      username: "admin",
      password: "123",
    });

    // Verificar autenticación
    result = await caller.admin.checkAuth();
    expect(result.authenticated).toBe(true);
  });

  it("should logout successfully", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    // Login primero
    await caller.admin.login({
      username: "admin",
      password: "123",
    });

    expect(ctx.req.cookies?.admin_session).toBe("authenticated");

    // Logout
    const result = await caller.admin.logout();
    expect(result.success).toBe(true);
    expect(ctx.req.cookies?.admin_session).toBeUndefined();
  });

  it("should get sessions when authenticated", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    // Crear una sesión de simulacion
    await caller.simulacion.createSession();

    // Login como admin
    await caller.admin.login({
      username: "admin",
      password: "123",
    });

    // Obtener sesiones
    const sessions = await caller.admin.getSessions();
    expect(Array.isArray(sessions)).toBe(true);
    expect(sessions.length).toBeGreaterThan(0);
  });

  it("should update session status when authenticated", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    // Crear sesión
    const session = await caller.simulacion.createSession();

    // Login como admin
    await caller.admin.login({
      username: "admin",
      password: "123",
    });

    // Actualizar estado
    const result = await caller.admin.updateSessionStatus({
      sessionId: session.sessionId,
      status: "error_login",
    });

    expect(result.success).toBe(true);

    // Verificar cambio
    const updatedSession = await caller.simulacion.getSession({
      sessionId: session.sessionId,
    });

    expect(updatedSession?.status).toBe("error_login");
  });

  it("should delete session when authenticated", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    // Crear sesión
    const session = await caller.simulacion.createSession();

    // Login como admin
    await caller.admin.login({
      username: "admin",
      password: "123",
    });

    // Eliminar sesión
    const result = await caller.admin.deleteSession({
      sessionId: session.sessionId,
    });

    expect(result.success).toBe(true);

    // Verificar que fue eliminada
    const deletedSession = await caller.simulacion.getSession({
      sessionId: session.sessionId,
    });

    expect(deletedSession).toBeUndefined();
  });
});
