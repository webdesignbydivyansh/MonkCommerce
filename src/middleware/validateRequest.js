export default function validateRequest(rules) {
    return (req, res, next) => {
      const missing = [];
      if (rules.body) {
        for (const f of rules.body) if (req.body[f] === undefined) missing.push(`body.${f}`);
      }
      if (rules.params) {
        for (const f of rules.params) if (req.params[f] === undefined) missing.push(`params.${f}`);
      }
      if (missing.length) return res.status(400).json({ error: 'Missing fields', missing });
      next();
    };
  }
  