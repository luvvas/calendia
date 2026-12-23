import type { Catalog, Resources } from "../../types";

const landing: Catalog<Resources["landing"]> = {
    tabs: {
        home: "Home",
        features: "Features",
        about: "About",
    },
    header: {
        signIn: "Sign in",
        haveInvitation: "I have an invitation",
    },
    footer: {
        tagline: "Practice management for psychologists in Brazil.",
        privacy: "Privacy",
        terms: "Terms",
    },
    hero: {
        badge: "Closed beta · free during this phase",
        title: "Run your practice, <highlight>your own way</highlight>",
        description:
            "Scheduling, clinical records, finances and documents in one place. Simple, secure and made for psychologists.",
        joinBeta: "I want to join the beta",
        haveAccount: "I already have an account",
        carousel: {
            role: "carousel",
            label: "Calendia features",
        },
        schedule: {
            title: "Today's sessions",
            date: "Tuesday, 15 December",
            action: "New session",
            individual: "Individual session",
            couple: "Couples therapy",
            assessment: "Psychological assessment",
            chipTitle: "Reminder sent",
            chipDetail: "Tomorrow's session",
        },
        record: {
            title: "Session record",
            subtitle: "Ana Beatriz · session 12",
            action: "Finalize",
            complaint: "Main complaint",
            progress: "Progress",
            anxiety: "Anxiety",
            sleep: "Sleep",
            chipTitle: "Clinical record saved",
            chipDetail: "Encrypted",
        },
        finance: {
            title: "Income this month",
            month: "December 2026",
            action: "Add",
            comparison: "+12% compared to November",
            months: {
                jul: "Jul",
                aug: "Aug",
                sep: "Sep",
                oct: "Oct",
                nov: "Nov",
                dec: "Dec",
            },
            chipTitle: "Payment received",
            chipDetail: "R$ 219,00 via Pix",
        },
        call: {
            title: "Online session",
            action: "Join",
            you: "You",
            chipTitle: "Link sent",
            chipDetail: "Nothing to install",
        },
    },
    modules: {
        title: "Everything works together",
        subtitle: "Each feature is designed around real clinical routines.",
        items: {
            appointments: {
                title: "Schedule",
                description:
                    "A calendar with daily, weekly and monthly views. Bring in your Google Calendar events and review them before importing.",
            },
            patients: {
                title: "Patients",
                description:
                    "Complete patient profiles, clinical history, a timeline of records and quick access to information.",
            },
            records: {
                title: "Clinical records",
                description:
                    "Records marked as draft or finalized, PDF attachments and a history organized by session.",
            },
            financial: {
                title: "Finances",
                description: "Cash flow tracking, income and expense transactions, charts and CSV import.",
            },
            documents: {
                title: "Documents",
                description:
                    "A library of PDF documents and templates you can upload, view, download and edit the details of.",
            },
            clinics: {
                title: "Clinics",
                description: "Manage your links to shared clinics and see the other professionals' appointments.",
            },
        },
    },
    security: {
        title: "Data security",
        subtitle:
            "Clinical data is sensitive. Every layer of Calendia was designed to keep your information and your patients' information protected.",
        items: {
            encryption: {
                title: "Encrypted patient data",
                description:
                    "Your patients' names, CPF numbers, clinical records, documents and financial data are encrypted before being saved. Only you, signed in to the platform, can view them.",
            },
            isolation: {
                title: "Each psychologist sees only their own data",
                description:
                    "Your patients, clinical records and financial records are completely isolated from other users of the platform. No other professional has access to your data.",
            },
            backup: {
                title: "Automatic daily backup",
                description:
                    "Your data is backed up automatically every day. If you need to, you can download a complete copy at any time in Profile → Export my data.",
            },
            files: {
                title: "Files always private",
                description:
                    "Clinical documents and PDFs are kept in secure storage and can only be opened through temporary links created at the moment of access — they are never publicly exposed.",
            },
        },
    },
    norms: {
        title: "The laws and standards that guide the system",
        footnote:
            "It's all in writing in the <privacy>privacy policy</privacy> and the <terms>terms of use</terms>.",
        items: {
            lgpd: {
                title: "LGPD",
                description:
                    "Brazil's data protection law (Law No. 13,709/2018). Health data is sensitive; you can access, copy and delete yours.",
            },
            marcoCivil: {
                title: "Marco Civil da Internet",
                description:
                    "Brazil's internet law (Law No. 12,965/2014). Privacy of communications and data protection for internet users.",
            },
            ethics: {
                title: "Psychologists' Code of Ethics",
                description:
                    "CFP Resolution No. 010/2005. Confidentiality also applies to what is stored in the system.",
            },
            records: {
                title: "CFP Resolution No. 001/2009",
                description: "Mandatory documentation (clinical records), kept for at least 5 years.",
            },
        },
    },
    faq: {
        title: "Frequently asked questions",
        subtitle: "Common questions before creating an account.",
        items: {
            free: {
                question: "Is Calendia free?",
                answer: "During the beta, yes: there is no charge to sign up or use the modules. After the beta, Calendia will have an affordable price, meant to cover the costs of keeping the system running. The price and the date are agreed with the people taking part in the beta and announced in advance.",
            },
            install: {
                question: "Do I need to install anything?",
                answer: "No. Calendia runs entirely in the browser — an up-to-date Chrome, Firefox, Edge or Safari. If you prefer, you can install Calendia as an app on your computer from the Chrome, Edge or Safari menu.",
            },
            visibility: {
                question: "Can other psychologists see my data?",
                answer: "No. Each psychologist sees only their own patients, clinical records, transactions and documents.",
            },
            clinic: {
                question: "Can I use it with my clinic?",
                answer: "Yes. The Clinics module lets you link professionals to a clinic by email. Once linked, you can see the other members' appointments in that space.",
            },
            importFinances: {
                question: "How do I import my existing financial data?",
                answer: "The Finances module accepts financial data imports. Just export from your current system as a .csv file and import it on the transactions screen.",
            },
            googleCalendar: {
                question: "Does it integrate with Google Calendar?",
                answer: "Yes, to bring events from Google into Calendia. In the Schedule module you connect your Google account and review the events before importing. Calendia only reads your Google Calendar: appointments created here are not sent there.",
            },
        },
    },
    tour: {
        title: "See the system in action",
        subtitle: "Browse the modules and get to know the Calendia interface.",
        goToSlide: "Go to slide {{number}}",
        enlarge: "Enlarge the {{module}} screen",
        screenshot: "{{module}} screen",
        enlargedScreenshot: "{{module}} screen, enlarged",
        enlarged: "Enlarged screen",
        reminderAddress: "Email received by the patient",
        slides: {
            appointments: {
                title: "Schedule",
                subtitle: "Your week organized in a few clicks",
                description:
                    "Create a weekly series in one go, drag a session to reschedule it and see the day's free slots. If there is a conflict, Calendia warns you before saving.",
            },
            reminder: {
                title: "Email reminders",
                subtitle: "Fewer missed sessions, without you having to remember",
                description:
                    "Patients receive an email before the session with the date, time and online session link. You choose how far in advance.",
            },
            onlineSession: {
                title: "Online session",
                subtitle: "Video calls designed for therapy sessions",
                description:
                    "Patients join through a link, with nothing to install. During the session, use the chat, draw on the whiteboard and share your screen. Chat messages are not saved.",
            },
            patients: {
                title: "Patients",
                subtitle: "Complete profiles and history",
                description:
                    "Manage all your patients in one place. Quickly find contact details, session history and the clinical timeline.",
            },
            records: {
                title: "Clinical records",
                subtitle: "Records organized by session",
                description:
                    "Write clinical records as draft or finalized. Attach PDFs, organize by date and keep the clinical history secure and accessible.",
            },
            charges: {
                title: "Charges",
                subtitle: "Know who has paid and who hasn't yet",
                description:
                    "A completed session becomes a charge for the amount agreed with the patient. Record the payment, open the charge in WhatsApp with the Pix copy-and-paste code and print the receipt.",
            },
            financial: {
                title: "Finances",
                subtitle: "Your practice's income and expenses",
                description:
                    "Track income and expenses, view cash flow charts and import transactions from CSV to keep your finances organized.",
            },
            clinics: {
                title: "Clinics",
                subtitle: "Shared rooms without double bookings",
                description:
                    "Add the clinic's rooms and invite your colleagues. The same room is never booked twice at the same time, and no one sees data about anyone else's patients.",
            },
            documents: {
                title: "Documents",
                subtitle: "A library of templates and PDF files",
                description:
                    "Store contracts, intake form templates and other PDF documents. View, download and edit their details right on the platform.",
            },
            home: {
                title: "Home",
                subtitle: "Your day at the practice on one screen",
                description:
                    "When you sign in, you see upcoming sessions, pending payments, birthdays and the clinical records still to be finalized.",
            },
        },
    },
    extras: {
        title: "And there's more",
        items: {
            googleCalendar: {
                title: "Google Calendar events",
                description:
                    "Connect your account and review the events before importing. Calendia only reads your Google Calendar and never changes it.",
            },
            spreadsheet: {
                title: "Finances in Excel",
                description: "Export the month's transactions as CSV, with totals, ready to open in Excel or LibreOffice.",
            },
            ownership: {
                title: "Your data is yours",
                description:
                    "Download everything in a .zip file whenever you want, including the PDFs from documents and clinical records.",
            },
        },
    },
    about: {
        title: "About <highlight>Calendia</highlight>",
        intro: "<strong>Calendia</strong> is a management system for psychology practices: schedule, patients, clinical records, finances, documents, clinics and video calls, all in the browser. It is in closed beta and free during this phase; afterwards, it will have an affordable price, meant to cover costs rather than make a profit.",
        origin: "It came from two things: the real need of psychologists in Brazil for a practical tool for the day-to-day of their practice, and the desire to build something with an impact on the community, solving a genuine problem instead of making a portfolio project. Today, the calendar is on the phone, clinical records in a notebook, finances in a spreadsheet and conversations on WhatsApp, each in a different place. The idea is to bring all of that together.",
        nameOrigin: "calendula + calendar",
        nameMeaning: "The flower that evokes care, and the calendar that organizes the practice's routine.",
        team: {
            title: "Who's behind it",
            photo: "Photo of {{name}}",
            role: "Developer of Calendia",
            degree: "Degree in Systems Analysis and Development · UFPR",
            postgraduate: "Postgraduate specialization in Applied Artificial Intelligence · UFPR",
        },
        cycle: {
            title: "How the project evolves",
            subtitle:
                "The goal is to build the system by listening to the people who see patients. To do that, a cycle repeats every week.",
            items: {
                conversations: {
                    title: "Weekly conversations",
                    description:
                        "Every week, a conversation with psychologists who don't use Calendia yet, to understand different routines and pain points.",
                },
                priorities: {
                    title: "Priorities set with the beta group",
                    description: "The people in the beta help decide what comes first.",
                },
                building: {
                    title: "Building",
                    description: "What was agreed is developed and released, with a note on what changed.",
                },
                feedback: {
                    title: "Use and feedback",
                    description:
                        "The group uses it day to day and shares what works and what doesn't. And the cycle starts again.",
                },
            },
        },
    },
    legal: {
        updatedAt: "Last updated: {{date}}",
        backToHome: "← Back to home",
        privacyPolicy: {
            title: "Privacy Policy",
            date: "December 2026",
        },
        termsOfUse: {
            title: "Terms of Use",
            date: "December 2026",
        },
    },
};

export default landing;
