export interface ServerEnvironment {
  port: number;
  clientOrigins: string[];
  mongoUri: string;
}

export function validateEnvironment(): ServerEnvironment {
  const issues: string[] = [];
  const portValue = process.env.PORT?.trim() || '5000';
  const port = Number(portValue);
  const mongoUri = process.env.MONGODB_URI?.trim() ?? '';
  const clientUrl = process.env.CLIENT_URL?.trim() ?? '';
  const jwtSecret = process.env.JWT_SECRET?.trim() ?? '';

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    issues.push('PORT must be a valid port number');
  }
  if (!/^mongodb(?:\+srv)?:\/\//i.test(mongoUri)) {
    issues.push('MONGODB_URI must be a valid MongoDB connection URI');
  }
  if (!clientUrl) {
    issues.push('CLIENT_URL must contain the frontend origin');
  } else {
    const invalidOrigin = clientUrl.split(',').some((value) => {
      try {
        return !['http:', 'https:'].includes(new URL(value.trim()).protocol);
      } catch {
        return true;
      }
    });
    if (invalidOrigin) issues.push('CLIENT_URL must contain valid HTTP(S) origins');
  }
  if (jwtSecret.length < 32 || /replace|placeholder|your_/i.test(jwtSecret)) {
    issues.push('JWT_SECRET must be a non-placeholder secret of at least 32 characters');
  }

  const optionalSecrets = [
    ['OPENROUTER_API_KEY', process.env.OPENROUTER_API_KEY],
    ['STRIPE_SECRET_KEY', process.env.STRIPE_SECRET_KEY],
    ['STRIPE_WEBHOOK_SECRET', process.env.STRIPE_WEBHOOK_SECRET],
  ] as const;
  for (const [name, value] of optionalSecrets) {
    if (!value?.trim() || /replace|placeholder|your_/i.test(value)) {
      console.warn(`${name} is missing or still a placeholder; its integration will be unavailable.`);
    }
  }

  if (issues.length) {
    throw new Error(`Invalid server configuration: ${issues.join('; ')}`);
  }

  return {
    port,
    clientOrigins: clientUrl.split(',').map((origin) => origin.trim().replace(/\/+$/, '')),
    mongoUri,
  };
}
