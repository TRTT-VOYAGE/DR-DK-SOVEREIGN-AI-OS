# রিপোজিটরি অডিটর — ব্যবহার নির্দেশিকা

## কাজ
এই টুল GitHub-এর মালিকানাধীন রিপোজিটরিগুলো একসাথে তালিকাভুক্ত করে। প্রতিটির পরিচয়, public/private অবস্থা, default branch, fork/upstream, license এবং README-র লিংক সম্পর্কে প্রমাণসহ রিপোর্ট তৈরি করে।

## চালানোর নিয়ম

Python 3.11+ লাগবে। GitHub token নিরাপদ environment variable-এ দিতে হবে; কোড, কমান্ডের argument, README বা রিপোর্টে token লিখবে না।

```bash
export GITHUB_TOKEN="..."
python -m tools.repository_auditor --out repository-audit.json --csv repository-audit.csv
```

বাইরের HTTP লিংকও পরীক্ষা করতে চাইলে:

```bash
python -m tools.repository_auditor --check-links --timeout 8
```

## রিপোর্টের অর্থ

- `AUDITED`: README পাওয়া গেছে এবং বর্তমান নিয়মে চেকযোগ্য লিংকগুলো পরীক্ষা হয়েছে।
- `PARTIAL`: README অনুপস্থিত/পড়া যায়নি, অথবা relative path-এর মতো অংশ পরীক্ষা হয়নি।
- `FAILED`: ওই রিপোজিটরির অডিটে ত্রুটি হয়েছে।
- `AUTH_REQUIRED`: লিংক বা রিসোর্সে অনুমতি দরকার।
- `TIMEOUT_OR_NETWORK_ERROR`: নেটওয়ার্ক/সময় সীমার কারণে ফল নিশ্চিত নয়।
- `RELATIVE_NOT_CHECKED`: local path; remote code tree যাচাই ছাড়া PASS বলা যাবে না।

## নিরাপত্তা সীমা

- টুলটি **শুধু পড়বে**; GitHub-এ কোনো ফাইল, branch, PR, setting বা secret পরিবর্তন করবে না।
- Token environment থেকে পড়ে; report-এ লেখা হয় না।
- URL-এর userinfo ও secret-সদৃশ query value report-এ redacted হয়।
- প্রথম সংস্করণ local relative asset, পূর্ণ code tree, workflow execution, security advisory এবং production runtime পরীক্ষা করে না।
- কোনো repository-তে পরিবর্তন দরকার হলে আলাদা scoped branch, PR, test ও অনুমোদন লাগবে।

## বর্তমান অবস্থা

এই PR-এ টুলের কোড ও unit test যোগ হয়েছে। GitHub Actions-এ test ফল পাওয়া না পর্যন্ত CI-কে **NOT TESTED** ধরতে হবে। ২৫১টি রিপোজিটরির live audit এখনো চালানো হয়নি।
