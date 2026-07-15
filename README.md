# SkillSwap Community — Next.js 15 & Supabase Skill Sharing Platform

[![SkillSwap Live](https://img.shields.io/badge/SkillSwap-Live-00e5ff?style=for-the-badge&logo=vercel)](https://skillswap-community-seven.vercel.app/)
[![GitHub Repository](https://img.shields.io/badge/GitHub-Repository-7c3aed?style=for-the-badge&logo=github)](https://github.com/Vishwavaran7/skillswap)
[![Next.js](https://img.shields.io/badge/Next.js-16.2-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Database-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4.0-38B2AC?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

> **SkillSwap Community** is a modern web application designed to connect individuals seeking to exchange skills. Built with Next.js 16, TypeScript, Tailwind CSS, and Supabase, the platform allows users to find local or remote study/practice partners, initiate swap requests, match based on mutually beneficial skills, chat in real-time, and leave reviews.

---

## 🌟 Key Features

*   👤 **Interactive User Profiles:** Create and customize profiles including avatars, bio, location, and tags for skills you want to **teach** or **learn**.
*   🏷️ **Skills Directory:** Categorized skills catalog allowing easy browsing of technical, creative, and academic skill sets.
*   🤝 **Matchmaking System:** Automatic and manual matching matching algorithms pairing users whose offering skills align with another user's learning needs.
*   💬 **Real-time Messaging:** Safe communication channels between matched users to organize skill-exchange sessions.
*   ⭐ **Peer Review & Ratings:** Rating system (1-5 stars with comments) enabling community trust and accountability after completing a swap.
*   🔒 **Row-Level Security (RLS):** Complete data isolation and security policies enforced at the database level using Supabase auth.

---

## 🛠️ Tech Stack

| Component | Technologies Used |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router), React 19 |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS v4.0, Framer Motion (animations), shadcn/ui (components) |
| **Backend & DB** | Supabase (PostgreSQL, Realtime, Storage, Auth) |
| **State & Alerts** | Sonner (toasts), Lucide React (icons) |
| **Deployment** | Vercel |

---

## 🗄️ Database Schema (Supabase PostgreSQL)

The backend runs on Supabase PostgreSQL with the following core table structures (view details in [supabase_schema.sql](file:///c:/Skill%20swap/supabase_schema.sql)):

*   **`profiles`**: User metadata linked to Supabase Auth (`auth.users`).
*   **`skills`**: Master list of skills and categories (e.g., Coding, Photography, Languages).
*   **`user_skills`**: Junction table mapping users to skills, tagged with `teach` or `learn` and proficiency levels (1-5).
*   **`swap_requests`**: Advertisements indicating what skill a user is offering and what they are looking for.
*   **`matches`**: Connects two swap requests/profiles once a match is accepted.
*   **`messages`**: Real-time communication logs within matches.
*   **`reviews`**: Ratings and feedback exchanged between participants.

---

## 📂 Repository Structure

```text
skill-swap/
│
├── public/                  # Static assets & public images
├── src/
│   ├── app/                 # Next.js app router pages & layouts
│   │   ├── layout.tsx
│   │   ├── page.tsx         # Homepage / landing view
│   │   └── swaps/           # Swap creation and matching interfaces
│   │
│   ├── components/          # Reusable UI components (buttons, cards, forms)
│   └── lib/                 # Supabase client configurations and helper utilities
│
├── .env.local               # Environment credentials (ignored by Git)
├── package.json             # NPM dependencies & scripts
├── supabase_schema.sql      # Database schema and RLS policies
├── tsconfig.json            # TypeScript configuration
└── README.md                # Project documentation
```

---

## 🚀 Local Setup & Installation

### 1. Clone the Repository
```bash
git clone https://github.com/Vishwavaran7/skillswap.git
cd skillswap
```

### 2. Install NPM Packages
```bash
npm install
```

### 3. Setup Supabase
1. Create a project at [supabase.com](https://supabase.com).
2. Execute the queries in `supabase_schema.sql` inside the Supabase SQL Editor.
3. Enable Email/Password Auth in your Supabase Auth settings.

### 4. Configure Environment Variables
Create a `.env.local` file in the root directory:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 5. Start the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## ✉️ Contact & Support

Created by **Vishwavaran V**

*   **Email:** [vishwavaran7@gmail.com](mailto:vishwavaran7@gmail.com)
*   **LinkedIn:** [linkedin.com/in/vishwavaran](https://www.linkedin.com/in/vishwavaran)
*   **Portfolio:** [Vishwavaran's Portfolio](https://Vishwavaran7.github.io/portfolio/)
