# Security Policy

## Supported Versions

We currently support the following versions with security updates:

| Version | Supported          |
| ------- | ------------------ |
| 0.1.x   | :white_check_mark: |
| < 0.1   | :x:                |

## Reporting a Vulnerability

If you discover a security vulnerability, please **do not** open a public issue. Instead, please email the maintainers directly or use GitHub's private vulnerability reporting feature.

### What to Include

When reporting a vulnerability, please include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if you have one)

### Response Time

We will acknowledge receipt of your report within 48 hours and provide an initial assessment within 7 days.

### Disclosure Policy

- We will work with you to understand and resolve the issue quickly
- We will not disclose the vulnerability publicly until a fix is available
- We will credit you for the discovery (unless you prefer to remain anonymous)

## Security Best Practices

### For Contributors

- Never commit API keys, secrets, or credentials
- Use environment variables for sensitive configuration
- Review code changes carefully before merging
- Keep dependencies up to date

### For Users

- Do not share your `.env.local` file
- Use strong passwords for any accounts
- Keep your dependencies updated
- Report suspicious activity immediately

## Known Security Considerations

### Environment Variables

- Never commit `.env.local` or any file containing secrets
- Use `.env.example` as a template (it contains no real values)
- Rotate API keys regularly
- Use different keys for development and production

### Dependencies

- We regularly update dependencies to patch security vulnerabilities
- Run `npm audit` regularly to check for known vulnerabilities
- Report any security issues in dependencies

### Data Storage

- Game state is stored in browser localStorage (client-side only)
- No user data is sent to external servers (unless using Supabase)
- If using Supabase, ensure proper Row Level Security (RLS) policies are configured

## Contact

For security concerns, please use GitHub's private vulnerability reporting or contact the maintainers directly.
