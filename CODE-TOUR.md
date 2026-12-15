# Code Tour — AOU AI Campus Assistant

Use this when reviewing the code during the defence.

## Start here

| Question | File |
|---|---|
| How does the app start? | `src/main.tsx` |
| Where are views and portal rules? | `src/App.tsx` |
| Where is login? | `src/components/SignInView.tsx` |
| Where are auth/session/profile rules? | `src/lib/auth.tsx` |
| Where is the Supabase client? | `src/lib/supabase.ts` |
| Where does the browser call n8n? | `src/lib/api.ts` |
| Where is the Vite proxy? | `vite.config.ts` |

## Login and JWT

1. `SignInView.tsx` calls `supabase.auth.signInWithPassword`.
2. Supabase Auth verifies the password and returns a session.
3. `auth.tsx` stores the session and loads `profiles`.
4. `roleFromProfile()` maps `profiles.roles` to student/staff/admin.
5. `App.tsx` sends `authSession.access_token` to n8n as `user_jwt`.
6. n8n forwards it to Supabase as `Authorization: Bearer`.
7. Supabase identifies the user with `auth.uid()`; RLS applies.

## Portal data

| Feature | File | Database call |
|---|---|---|
| Student dashboard | `src/lib/portalData.ts` | `get_student_dashboard` |
| Staff dashboard | `src/lib/portalData.ts` | `get_staff_dashboard` |
| Admin users | `src/lib/portalData.ts` | `get_admin_users` |
| Admin user actions | `src/lib/portalData.ts` | Edge Function `admin-update-user` |
| Student holds/invoices/advisor | Student agent tools | RPCs |
| Staff exams/attendance/advisee | Staff agent tools | RPCs |

## RAG and database

| Concept | Where |
|---|---|
| Vector storage | `document_chunks.embedding vector(768)` |
| Chunk table | `17_rag_documents.sql` |
| Similarity search | `match_document_chunks` |
| Knowledge articles | `knowledge_articles` + `match_knowledge` |
| RLS | `09_rls.sql` |
| Student/staff/exam RPCs | `10_views_rpc.sql`, `21_`, `36_`–`43_` |
| Admin actions/audit | `44_admin_audit.sql`, `admin-update-user` |

## HITL loop

| Step | Code |
|---|---|
| Unanswered question | `log_unanswered_question` |
| Admin queue | `AdminHitlView.tsx` |
| Publish | Admin publish RPC / `AdminHitlView.tsx` |
| Embedding | n8n `08_embed_pending_articles` |
| Semantic recall | `match_knowledge` / `search_knowledge_semantic` |

## Most likely questions

**Where is the service-role key?**  
Only in n8n credentials and Edge Function secrets. Never in the React app.

**Where is RLS?**  
`09_rls.sql`; Supabase enforces it, not the prompt.

**Where is the JWT sent?**  
`App.tsx` → `api.ts` (`user_jwt` body) → n8n tool header → Supabase.

**Where is the vector database?**  
It is pgvector inside Supabase PostgreSQL, not a separate database.

**Why a Vite proxy?**  
To avoid browser CORS during development; production uses `VITE_N8N_BASE_URL`.

**Where are the 24 tests?**  
Report Appendix C and `AOU-AI-Campus-Assistant-24-Test-Cases.xlsx`.
