
module.exports = {
  OTP_EXPIRY_MS: 10 * 60 * 1000,
  OTP_LENGTH: 4,
  JWT_EXPIRY: "1d",
  SALT_ROUNDS: 10,
  EMAIL_API: "https://appistanapis.appistansoft.com/api/send-email",
  JWT_SECRET: process.env.JWT_SECRET,
};
