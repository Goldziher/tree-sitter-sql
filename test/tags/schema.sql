CREATE SCHEMA shop;
--            ^ definition.module

CREATE TABLE IF NOT EXISTS shop.customers (id INT PRIMARY KEY, name TEXT);
--                              ^ definition.class
--                                         ^ definition.field
--                                                             ^ definition.field

CREATE TABLE orders (buyer INT REFERENCES shop.customers (id));
--           ^ definition.class
--                   ^ definition.field
--                                             ^ reference.class

CREATE VIEW open_orders AS SELECT buyer FROM orders;
--          ^ definition.class
--                                           ^ reference.class

CREATE MATERIALIZED VIEW totals AS SELECT count(*) FROM shop.customers;
--                       ^ definition.class
--                                        ^ reference.call
--                                                           ^ reference.class

CREATE TYPE status AS ENUM ('new', 'paid');
--          ^ definition.enum

CREATE TYPE pair AS (a INT, b INT);
--          ^ definition.type

CREATE FUNCTION twice(n INT) RETURNS INT AS $$ SELECT n * 2 $$ LANGUAGE sql;
--              ^ definition.function

CREATE PROCEDURE purge() LANGUAGE sql AS $$ DELETE FROM orders $$;
--               ^ definition.function

CREATE SEQUENCE order_ids;
--              ^ definition.variable

CREATE TRIGGER log_order AFTER INSERT ON orders FOR EACH ROW EXECUTE FUNCTION record();
--             ^ definition.function
--                                                                            ^ reference.call

SELECT twice(t.total) FROM totals AS t JOIN shop.orders AS o ON o.buyer = t.id;
--     ^ reference.call
--                         ^ reference.class
--                                               ^ reference.class
