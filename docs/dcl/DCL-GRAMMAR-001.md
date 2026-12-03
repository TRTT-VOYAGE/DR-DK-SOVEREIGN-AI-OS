# DCL-GRAMMAR-001 v0.1

## ১. উদ্দেশ্য

DCL শুধু ঘোষণা করবে, কোড রান করাবে না। মানুষ লিখবে, Parser পড়বে, AI বুঝবে।

## ২. Lexical Rules

- **Keywords:** সব ছোট হাতের: `diamond`, `app`, `build`, `deploy`, `policy`, `gate`, `approve`
- **Identifier:** `[a-z][a-z0-9_-]*` যেমন `my-shop`, `invoice-app`
- **String:** `" "` এর ভিতরে। যেমন `"My Shop"`
- **Number:** `123`, `49.99`
- **Comment:** `#` দিয়ে শুরু
- **শেষ:** প্রত্যেক লাইন নতুন লাইনে শেষ হবে, সেমিকোলন লাগবে না।
