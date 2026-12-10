import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const wishlists = sqliteTable("wishlists", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  note: text("note"),
  createdAt: integer("created_at").notNull(),
});

export const wishes = sqliteTable("wishes", {
  id: text("id").primaryKey(),
  wishlistId: text("wishlist_id").notNull().references(() => wishlists.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  details: text("details"),
  url: text("url"),
  position: integer("position").notNull(),
});
