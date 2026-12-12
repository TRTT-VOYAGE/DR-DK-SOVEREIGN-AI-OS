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
Program           ::= DiamondDecl (PolicyDecl | GateDecl)* AppDecl* (BuildCmd | DeployCmd)*

DiamondDecl       ::= "diamond" Identifier "{" DiamondBody "}"
DiamondBody       ::= (Version | Owner | Domain)*

PolicyDecl        ::= "policy" Identifier "{" PolicyBody "}"
PolicyBody        ::= (Allow | Deny | RequireApproval)*

GateDecl          ::= "gate" Identifier "{" GateBody "}"
GateBody          ::= (Check | OnFail)*

AppDecl           ::= "app" Identifier "{" AppBody "}"
AppBody           ::= (Name | Type | Region)* PolicyRef (Name | Type | Region | PolicyRef)*

BuildCmd          ::= "build" Identifier "from" Identifier
DeployCmd         ::= "deploy" Identifier "to" Identifier

Version           ::= "version" String
Owner             ::= "owner" String
Domain            ::= "domain" String
Name              ::= "name" String
Type              ::= "type" String
Region            ::= "region" String
PolicyRef         ::= "use-policy" Identifier
Allow             ::= "allow" String
Deny              ::= "deny" String
RequireApproval   ::= "require-approval" ("true" | "false")
Check             ::= "check" String
OnFail            ::= "on-fail" String
```

**Grammar consistency notes**

- `Program` enforces the declared order: one diamond declaration first; policy and gate declarations next; app declarations after them; build and deploy commands last.
- Every app declaration must contain at least one `use-policy` reference.
- Quoted values in the supplied examples are represented as `String` in the productions for `Type`, `Region`, `Allow`, `Deny`, `Check`, and `OnFail`.
- `DeployCmd` is reachable from a complete `Program`.
- The boolean alternatives for `RequireApproval` are grouped explicitly: exactly one of `"true"` or `"false"`.
- These productions define document structure and syntax. The gate-pass requirement is a semantic validation rule; this grammar alone cannot establish that a gate actually passed.
- DCL does not execute `build` or `deploy`, grant permissions, or define runtime behavior.

## ৪. Precedence ও Validation Rules

DCL declaration ও command order:

1. `diamond` সবার আগে থাকবে।
2. এরপর `policy` এবং `gate` declaration থাকবে।
3. এরপর `app` declaration থাকবে।
4. সবশেষে `build` এবং `deploy` command থাকবে।

অতিরিক্ত semantic constraints:

- কোনো `app`-এ অন্তত একটি `use-policy` থাকতে হবে; policy declaration ছাড়া app গ্রহণযোগ্য নয়।
- `deploy` করার আগে প্রাসঙ্গিক gate-এর সব check সফল হতে হবে।
- Gate-এর check ব্যর্থ হলে `on-fail` অনুযায়ী deploy block হবে।
- Precedence হলো DCL document validation-এর নিয়ম; এটি নিজে কোনো command execute করে না।

## ৫. Examples

### Example 1: Diamond Define

```dcl
# Example 1: Diamond Define
diamond trtt-voyage {
  version "0.1.0"
  owner "founder"
  domain "saas-os"
}
```

### Example 2: Policy

```dcl
# Example 2: Policy
policy eu-basic {
  allow "bKash"
  deny "crack-download"
  require-approval true
}
```

### Example 3: Gate

```dcl
# Example 3: Gate
gate quality-gate {
  check "security-scan"
  check "test-pass"
  on-fail "block-deploy"
}
```

### Example 4: App

```dcl
# Example 4: App
app my-shop {
  name "My Shop"
  type "ecommerce"
  region "eu"
  use-policy eu-basic
}
```

### Example 5: Build & Deploy

```dcl
# Example 5: Build & Deploy
build my-shop from trtt-voyage
deploy my-shop to cloudflare
```

## ৬. Error Rules

| Error Code | Condition | Message |
|---|---|---|
| `DCL-E001` | ভুল বা অজানা keyword | `Unknown keyword` |
| `DCL-E002` | policy reference ছাড়া app, অথবা প্রয়োজনীয় policy declaration অনুপস্থিত | `Policy required` |
| `DCL-E003` | gate check ব্যর্থ হওয়ার পর deploy করার চেষ্টা | `Deploy blocked by gate` |

Error rules are validation outcomes only. This specification does not implement a parser or execute any command.

## Scope Boundary

This file is the normative DCL v0.1 grammar and validation specification for the next parser-design phase. A parser implementation must follow this document; implementation is not included in this grammar-only change.
