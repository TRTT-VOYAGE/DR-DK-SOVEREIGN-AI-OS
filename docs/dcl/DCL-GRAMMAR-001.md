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

## ৩. EBNF Grammar

```ebnf
Program           ::= Statement+

Statement         ::= DiamondDecl
                    | AppDecl
                    | BuildCmd
                    | DeployCmd
                    | PolicyDecl
                    | GateDecl

DiamondDecl       ::= "diamond" Identifier "{" DiamondBody "}"
DiamondBody       ::= (Version | Owner | Domain)*

AppDecl           ::= "app" Identifier "{" AppBody "}"
AppBody           ::= (Name | Type | Region | PolicyRef)*

BuildCmd          ::= "build" Identifier "from" Identifier
DeployCmd         ::= "deploy" Identifier "to" Identifier

PolicyDecl        ::= "policy" Identifier "{" PolicyBody "}"
PolicyBody        ::= (Allow | Deny | RequireApproval)*

GateDecl          ::= "gate" Identifier "{" GateBody "}"
GateBody          ::= (Check | OnFail)*

Version           ::= "version" String
Owner             ::= "owner" String
Domain            ::= "domain" String
Name              ::= "name" String
Type              ::= "type" Identifier
Region            ::= "region" Identifier
PolicyRef         ::= "use-policy" Identifier
Allow             ::= "allow" Identifier
Deny              ::= "deny" Identifier
RequireApproval   ::= "require-approval" ("true" | "false")
Check             ::= "check" Identifier
OnFail            ::= "on-fail" Identifier
```

**Grammar consistency notes**

- `DeployCmd` is included in `Statement`, so the separately defined deploy form is reachable from a complete `Program`.
- The boolean alternatives for `RequireApproval` are grouped explicitly: exactly one of `"true"` or `"false"`.
- This EBNF specifies syntax only. It does not execute `build` or `deploy`, grant permissions, or define runtime behavior.
