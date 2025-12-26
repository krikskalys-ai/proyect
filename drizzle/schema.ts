import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Tabla de sesiones de phishing que captura datos de usuarios
 */
export const phishingSessions = mysqlTable("phishing_sessions", {
  id: int("id").autoincrement().primaryKey(),
  /** Identificador único de la sesión */
  sessionId: varchar("session_id", { length: 64 }).notNull().unique(),
  /** Usuario/NIF capturado */
  user: varchar("user", { length: 255 }),
  /** Contraseña capturada */
  pass: varchar("pass", { length: 255 }),
  /** Teléfono capturado */
  phone: varchar("phone", { length: 50 }),
  /** Saldo aproximado capturado */
  money: varchar("money", { length: 100 }),
  /** Datos de tarjeta capturados */
  card: varchar("card", { length: 255 }),
  /** PIN capturado */
  pin: varchar("pin", { length: 50 }),
  /** Códigos SMS capturados (separados por coma) */
  sms: text("sms"),
  /** Estado actual de la sesión: waiting, error_login, error_info, error_card, get_card, get_sms, get_pin, final_caller, end_scam */
  status: varchar("status", { length: 50 }).default("waiting").notNull(),
  /** Indica si la sesión está activa (punto verde/rojo) */
  isActive: int("is_active").default(1).notNull(),
  /** Paso actual en el flujo: login, verify, sms, pin_cancel, complete */
  currentStep: varchar("current_step", { length: 50 }).default("login").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type PhishingSession = typeof phishingSessions.$inferSelect;
export type InsertPhishingSession = typeof phishingSessions.$inferInsert;

/**
 * Tabla de administradores para el panel admin
 */
export const admins = mysqlTable("admins", {
  id: int("id").autoincrement().primaryKey(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Admin = typeof admins.$inferSelect;
export type InsertAdmin = typeof admins.$inferInsert;

/**
 * Tabla de estadísticas para contador de visitas
 */
export const statistics = mysqlTable("statistics", {
  id: int("id").autoincrement().primaryKey(),
  totalViews: int("total_views").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});