const required = ['MONGODB_URI', 'JWT_ACCESS_SECRET'];

if (process.env.NODE_ENV === 'production') {
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) {
    console.error(`Missing required production variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  if (process.env.JWT_ACCESS_SECRET.length < 32) {
    console.error('JWT_ACCESS_SECRET must contain at least 32 characters in production');
    process.exit(1);
  }
}

console.log('Pre-deployment environment check passed');
