export function validate(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message || "Check the form and try again.";
      return res.status(400).json({ error: message });
    }
    req.body = parsed.data;
    next();
  };
}
