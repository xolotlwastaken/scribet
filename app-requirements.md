# **Functional Requirements (MVP)**

## **F-Auth: Authentication & Accounts**

* **F-Auth-01 (P0)** — Users sign up/in/out with email & password via **Supabase Auth**.  
   **Acceptance:** Valid credentials sign in; invalid credentials show an error; password reset email can be requested.

* **F-Auth-02 (P0)** — **Email verification** is required before enabling recording and chat.  
   **Acceptance:** Unverified accounts are blocked from recording and chat until verified.

---

## **F-Record: In-App Audio Recording**

* **F-Record-01 (P0)** — Start/stop/pause recording in the **web app** with duration and a simple level meter.  
   **Acceptance:** Recording creates a local stream; UI state (recording/paused/stopped) updates within 200 ms.

* **F-Record-02 (P0)** — Stream audio chunks to the server for **near real-time transcription**.  
   **Acceptance:** Transcript text for short utterances appears within **≤ 3 s** of speech end.

---

## **F-Transcribe: ASR**

* **F-Transcribe-01 (P0)** — Automatic speech-to-text (English) with partial and final results, including timestamps.  
   **Acceptance:** **WER ≤ 12%** on clean lecture audio; each segment includes `start_ts` and `end_ts`.

---

## **F-Chunk: Chunking & Vectorization**

* **F-Chunk-01 (P0)** — Segment transcripts into **\~300–800 tokens** with **15–20% overlap**, sentence-aware.  
   **Acceptance:** All segments respect boundaries; overlap is within configured range.

* **F-Chunk-02 (P0)** — Generate embeddings and upsert into **Supabase Vector** with metadata: `user_id, folder_id, transcript_id, start_ts, end_ts, title`.  
   **Acceptance:** Each transcript produces ≥ N chunks (configurable); every chunk references source \+ timestamps.

---

## **F-Content: Minimal Transcript Management**

* **F-Content-01 (P0)** — View past recordings/transcripts; filter by **folder** and search by **title**.  
   **Acceptance:** List view displays transcript title, created date, and folder; selecting an item opens a read-only transcript with timestamps.

---

## **F-Folders: Organization**

* **F-Folders-01 (P0)** — Create/rename/delete folders; assign/move transcripts between folders (RAG scope).  
   **Acceptance:** Moving a transcript updates `folder_id` and triggers reindex of affected chunks.

---

## **F-Chat: Folder-Scoped RAG Chat**

* **F-Chat-01 (P0)** — Conversational UI to ask questions **scoped to a selected folder**.  
   **Acceptance:** Answers include **≥ 3 citations** with transcript title and **clickable timestamps**.

* **F-Chat-02 (P0)** — Retrieval \+ generation using **vector similarity (top-k)** and grounding with citations.  
   **Acceptance:** Returns grounded answer, **citations\[\]** (3–5 items), and a simple confidence indicator derived from retrieval score bands