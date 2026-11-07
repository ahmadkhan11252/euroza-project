import { Router } from "express";
import { catalogue } from "../catalogue.js";
import { requireAuth, loadUser } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth, loadUser);

router.get("/", (_req, res) => {
  res.json({
    countries: catalogue.map((country) => ({
      id: country.id,
      name: country.name,
      flag: country.flag,
      capital: country.capital,
      image: country.image,
      imageAlt: country.imageAlt,
      summary: country.summary,
      routes: country.routes.map((item) => ({
        id: item.id,
        title: item.title,
        summary: item.summary,
        group: item.group
      }))
    }))
  });
});

export default router;
