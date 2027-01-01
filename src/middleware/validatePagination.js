function validatePagination(req, res, next) {
  for (const name of ['page', 'limit']) {
    if (req.query[name] !== undefined && (!/^\d+$/.test(req.query[name]) || Number(req.query[name]) < 1)) {
      return res.status(400).json({
        success: false,
        message: `${name} must be a positive integer`,
      });
    }
  }

  return next();
}

module.exports = validatePagination;
