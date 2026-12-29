// Everything the pages show, in one place: edit here to update every page.
window.SITE = {
  email: "aishwaryabaliga386@gmail.com",
  linkedin: "https://www.linkedin.com/in/aishwarya-baliga-b-15b739322",
  github: "https://github.com/ab-304",
  projects: [
    {
      id: "phishing", name: "Phishing Email Detector", icon: "mail",
      short: "NLP classifier that catches 98.9% of phishing emails, with a Streamlit app that explains each verdict.",
      overview: "An end-to-end machine learning project that flags phishing emails. I trained and compared several models on about 82,000 emails, then added hand-built features that made the model much better at catching phishing.",
      points: [
        "Cleaned about 82,000 emails, removed duplicates and used a stratified train/test split",
        "Compared Naive Bayes, Logistic Regression and Random Forest on TF-IDF features",
        "Added engineered features (URL count, IP-based links, urgency words) on top of TF-IDF",
        "Raised phishing recall from 94.6% to 98.9%, with 98.7% accuracy",
        "Built a Streamlit app that shows the verdict, a confidence score and the words driving each prediction"
      ],
      stats: [["98.9%", "Phishing recall"], ["98.7%", "Accuracy"], ["~82k", "Emails in the dataset"]],
      tags: ["Python", "scikit-learn", "NLP", "TF-IDF", "Streamlit"],
      code: "https://github.com/ab-304/phishing-email-detector"
    },
    {
      id: "foodconnect", name: "FoodConnect", icon: "bowl", team: true,
      short: "Surplus food redistribution platform connecting caterers with verified NGOs and volunteers.",
      overview: "A Student–Teacher Research Project funded by the Mangalore Jesuit Education Society. FoodConnect helps event hosts and caterers hand surplus food to verified NGOs and volunteers before it goes to waste.",
      points: [
        "Role-based dashboards for event hosts, caterers, NGOs and volunteers",
        "Donation tracking and volunteer assignment",
        "NGO verification so food only goes to trusted organisations",
        "JWT authentication, bcrypt password hashing and rate-limited REST APIs",
        "Email notifications"
      ],
      stats: [["Funded", "Research project, MJES"], ["Live", "Deployed on Vercel"]],
      tags: ["React", "Node.js", "Express", "MongoDB", "Tailwind CSS", "JWT"],
      code: "https://github.com/shif-b317/FoodConnect", demo: "https://foodconnect-inky.vercel.app/"
    },
    {
      id: "skillbridge", name: "SkillBridge", icon: "bridge", team: true,
      short: "Student placement management system with job postings, application tracking and an admin dashboard.",
      overview: "A student placement management system. Students register, build profiles and apply for jobs, and admins manage students, recruiters and placement records from one dashboard.",
      points: [
        "Student registration, authentication and profiles",
        "Job posting and application tracking",
        "Admin dashboard for managing students, recruiters and placement records",
        "Built as a team with GitHub branches and pull requests"
      ],
      stats: [["MERN", "Full-stack JavaScript"], ["Team", "Branch and PR workflow"]],
      tags: ["React", "Node.js", "Express", "MongoDB", "JavaScript"],
      code: "https://github.com/ab-304/SkillBridge"
    },
    {
      id: "returnity", name: "Returnity", icon: "tag", team: true,
      short: "Lost and found system with secure, verified ownership claims and admin review.",
      overview: "A lost and found management system that makes sure items go back to their real owners. Claims are checked against private details only the owner would know, then reviewed by an admin.",
      points: [
        "Item reporting, search and filtering, and user authentication",
        "Ownership checks through private verification markers and a rule-based score",
        "Admin review workflow for every claim",
        "Item status tracking and evidence handling"
      ],
      stats: [["Flask", "Python back end"], ["Verified", "Rule-based claim scoring"]],
      tags: ["Python", "Flask", "MySQL", "HTML & CSS", "JavaScript"],
      code: "https://github.com/shif-b317/Returnity-Lost_And_Found_website"
    }
  ],
  skills: [
    { group: "Languages", items: ["Python", "SQL", "C#", "JavaScript", "PHP"] },
    { group: "AI and machine learning", items: ["NumPy", "Pandas", "scikit-learn", "NLP", "TF-IDF", "Streamlit"] },
    { group: "Web development", items: ["HTML", "CSS", "Tailwind CSS", "React.js", "ASP.NET", "Node.js", "Express.js"] },
    { group: "Databases", items: ["MySQL", "MongoDB", "Firebase"] },
    { group: "Tools and platforms", items: ["Git", "GitHub", "XAMPP", "Android Studio", "Visual Studio"] },
    { group: "Core concepts", items: ["OOP", "DBMS", "REST APIs", "CRUD operations"] },
    { group: "Soft skills", items: ["Problem solving", "Communication", "Team collaboration", "Quick learning", "Time management"] }
  ],
  timeline: [
    { kind: "Work", when: "Dec 2026 – Apr 2027", role: "AI Intern", org: "KVP Business Solutions, Mangaluru", desc: "Full-time AI internship working on real-world business scenarios and the Salesforce ecosystem." },
    { kind: "Work", when: "May – Jun 2026", role: "Cyber Security Intern", org: "Thiranex", desc: "Built a password strength analyzer with live weak, medium and strong ratings and suggestions; a simulated vulnerability scanner that checks HTTPS, open ports and outdated software and gives a security score; and a secure PHP and MySQL login system with bcrypt hashing, session management and prepared statements against SQL injection." },
    { kind: "Education", when: "2025 – 2027", role: "Master of Computer Applications (MCA)", org: "St Aloysius (Deemed to be University) – AIMIT Centre, Mangaluru", desc: "Currently pursuing." },
    { kind: "Education", when: "2022 – 2025", role: "Bachelor of Computer Applications (BCA)", org: "Canara College, Mangaluru", desc: "Graduated with a CGPA of 8.89." }
  ],
  achievements: [
    ["Winner, IT Manager", "National level at Christ University and Nitte University; interclass at Canara College"],
    ["32-hour hackathon participant", "CodeSprint"],
    ["Event Coordinator, Ideathon (Innovision 2026)", "St Aloysius (Deemed to be University), Mangaluru"],
    ["Master of Ceremonies", "Multiple college events and programs"]
  ],
  certifications: [
    ["Generative AI, AI for All, Python", "Infosys Springboard"],
    ["O Level, Python Language (English)", "NIELIT"],
    ["Fundamentals of Visualization with Tableau; Essential Design Principles for Tableau", "Coursera"],
    ["Cyber Security; Blockchain and its Application", "SWAYAM"]
  ]
};
