import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { addToCart, removeFromCart, viewCart } from "../services/cart";
import { getMenu, searchRestaurants } from "../services/catalog";
import { cancelOrder, placeOrder, previewOrder, trackOrder } from "../services/orders";
import { addItemShape, placeShape, searchShape } from "../services/schemas";

export const commerceRouter = Router();
commerceRouter.use(requireAuth);

commerceRouter.get("/restaurants", async (req, res) => {
  res.json(await searchRestaurants(req.user!, z.object(searchShape).parse(req.query)));
});
commerceRouter.get("/restaurants/:id/menu", async (req, res) => {
  res.json(await getMenu(req.user!, String(req.params.id)));
});

commerceRouter.get("/cart", async (req, res) => {
  res.json(await viewCart(req.user!));
});
commerceRouter.post("/cart/items", async (req, res) => {
  res.json(await addToCart(req.user!, z.object(addItemShape).strict().parse(req.body)));
});
commerceRouter.delete("/cart/items/:dishId", async (req, res) => {
  res.json(await removeFromCart(req.user!, String(req.params.dishId)));
});

commerceRouter.post("/orders/preview", async (req, res) => {
  res.json(await previewOrder(req.user!));
});
commerceRouter.post("/orders", async (req, res) => {
  const body = z.object(placeShape).partial().parse(req.body ?? {});
  res.status(201).json(await placeOrder(req.user!, body));
});
commerceRouter.get("/orders/:id", async (req, res) => {
  res.json(await trackOrder(req.user!, String(req.params.id)));
});
commerceRouter.post("/orders/:id/cancel", async (req, res) => {
  res.json(await cancelOrder(req.user!, String(req.params.id)));
});
