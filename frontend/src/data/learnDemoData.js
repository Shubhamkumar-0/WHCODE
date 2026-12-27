export const subjects = [
  {
    id: "operating-systems",
    code: "CSE-303",
    title: "Operating Systems",
    units: [
      {
        title: "Introduction to Operating Systems",
        topics: [
          {
            title: "What an operating system does",
            minutes: 5,
            notes:
              "An operating system manages a computer's hardware and provides common services to applications. It coordinates the processor, memory, storage, and input/output devices, while giving users and programs a consistent way to interact with the machine.",
          },
          {
            title: "Kernel, system calls, and user mode",
            minutes: 6,
            notes:
              "The kernel is the privileged core of an operating system. Applications request protected services through system calls; the processor switches from user mode to kernel mode so the operating system can perform the operation safely.",
          },
        ],
      },
      {
        title: "Processes and Threads",
        topics: [
          {
            title: "Process states and context switching",
            minutes: 7,
            notes:
              "A process moves between states such as ready, running, and waiting. A context switch saves the current process state and restores another one, allowing the operating system to share the processor among multiple tasks.",
          },
          {
            title: "Threads and concurrency",
            minutes: 6,
            notes:
              "Threads are execution paths within a process. Threads share process resources but have their own execution state, which makes concurrent work possible while requiring care around shared data.",
          },
        ],
      },
    ],
  },
  {
    id: "database-systems",
    code: "CSE-304",
    title: "Database Management Systems",
    units: [
      {
        title: "Database Foundations",
        topics: [
          {
            title: "Relational data and tables",
            minutes: 5,
            notes:
              "A relational database organizes data into tables. Rows represent records and columns represent attributes; keys and constraints help maintain identity and consistency between related data.",
          },
          {
            title: "Primary and foreign keys",
            minutes: 6,
            notes:
              "A primary key uniquely identifies a row in its table. A foreign key refers to a key in another table, expressing a relationship and helping the database enforce referential integrity.",
          },
        ],
      },
      {
        title: "SQL and Querying",
        topics: [
          {
            title: "Filtering and sorting results",
            minutes: 6,
            notes:
              "SQL queries select data from tables. Filtering narrows rows to those matching a condition, while sorting arranges the result by one or more columns for easier interpretation.",
          },
          {
            title: "Joins between tables",
            minutes: 7,
            notes:
              "A join combines related rows from multiple tables using a matching condition. Inner joins return matching pairs; outer joins can also retain unmatched rows from one or both sides.",
          },
        ],
      },
    ],
  },
  {
    id: "computer-networks",
    code: "CSE-305",
    title: "Computer Networks",
    units: [
      {
        title: "Network Models",
        topics: [
          {
            title: "Layers and encapsulation",
            minutes: 6,
            notes:
              "Layered network models divide communication responsibilities into manageable parts. As data moves down the sender's stack, each layer adds control information; the receiver removes it in reverse order.",
          },
          {
            title: "OSI and TCP/IP models",
            minutes: 6,
            notes:
              "The OSI model describes seven conceptual layers, while the TCP/IP model groups practical Internet protocols into fewer layers. Both models help explain how network functions relate.",
          },
        ],
      },
      {
        title: "Addressing and Routing",
        topics: [
          {
            title: "IP addresses and subnets",
            minutes: 7,
            notes:
              "An IP address identifies an interface on an IP network. A subnet prefix indicates which address bits identify the network, helping devices determine whether a destination is local or requires a router.",
          },
          {
            title: "How routers forward packets",
            minutes: 5,
            notes:
              "Routers inspect packet destination addresses and consult forwarding tables to choose a next hop. Each router forwards the packet toward its destination without needing the full application context.",
          },
        ],
      },
    ],
  },
  {
    id: "algorithms",
    code: "CSE-306",
    title: "Design and Analysis of Algorithms",
    units: [
      {
        title: "Algorithm Analysis",
        topics: [
          {
            title: "Time complexity and asymptotic notation",
            minutes: 7,
            notes:
              "Asymptotic notation describes how resource use grows with input size. Big O gives an upper growth bound, while analysis commonly compares algorithms by their dominant term as inputs become large.",
          },
          {
            title: "Best, average, and worst cases",
            minutes: 5,
            notes:
              "Best-, average-, and worst-case analyses measure an algorithm under different input assumptions. Worst-case analysis is useful when a guaranteed upper bound matters.",
          },
        ],
      },
      {
        title: "Algorithmic Strategies",
        topics: [
          {
            title: "Divide and conquer",
            minutes: 6,
            notes:
              "Divide and conquer breaks a problem into smaller subproblems, solves them recursively, and combines their results. Merge sort is a familiar example of this strategy.",
          },
          {
            title: "Greedy method",
            minutes: 6,
            notes:
              "A greedy algorithm repeatedly makes a locally preferred choice. It produces an optimal result only when the problem has properties that justify those choices, so correctness needs a proof.",
          },
        ],
      },
    ],
  },
  {
    id: "software-engineering",
    code: "CSE-307",
    title: "Software Engineering",
    units: [
      {
        title: "Software Development Process",
        topics: [
          {
            title: "Requirements and user needs",
            minutes: 5,
            notes:
              "Requirements describe what a system should do and the constraints under which it operates. Clear, testable requirements connect user needs to implementation and verification.",
          },
          {
            title: "Planning an iterative project",
            minutes: 6,
            notes:
              "Iterative development delivers work in small increments. Teams gather feedback after each increment and refine priorities, reducing the risk of building the wrong thing.",
          },
        ],
      },
      {
        title: "Testing and Quality",
        topics: [
          {
            title: "Unit and integration testing",
            minutes: 6,
            notes:
              "Unit tests check small pieces of behavior in isolation. Integration tests check whether connected components work together across their boundaries.",
          },
          {
            title: "Reviews and maintainability",
            minutes: 5,
            notes:
              "Code reviews help identify defects and share context. Readable names, focused modules, and automated checks make software easier to change safely over time.",
          },
        ],
      },
    ],
  },
  {
    id: "computer-architecture",
    code: "CSE-308",
    title: "Computer Organization and Architecture",
    units: [
      {
        title: "Processor Fundamentals",
        topics: [
          {
            title: "Instruction cycle",
            minutes: 6,
            notes:
              "A processor fetches an instruction, decodes its operation, and executes it. The exact stages vary by architecture, but the cycle describes how program instructions are carried out.",
          },
          {
            title: "Registers and the datapath",
            minutes: 6,
            notes:
              "Registers provide small, fast storage inside the processor. The datapath moves and transforms values between registers, the arithmetic logic unit, and other processor components.",
          },
        ],
      },
      {
        title: "Memory Hierarchy",
        topics: [
          {
            title: "Cache and locality",
            minutes: 6,
            notes:
              "Caches keep recently or frequently used data close to the processor. Temporal and spatial locality explain why this often reduces average access time.",
          },
          {
            title: "Main memory and storage",
            minutes: 5,
            notes:
              "Main memory provides working space for active programs, while persistent storage retains data without power. Their different speed and capacity characteristics shape system design.",
          },
        ],
      },
    ],
  },
];

function catalogSubject(code, title, credits) {
  return {
    id: code.toLowerCase(),
    code,
    title,
    credits,
    unitCount: 6,
    units: [],
  };
}

export const semesterSubjects = {
  "1": [
    catalogSubject("CSE111", "Orientation to Computing", 3),
    catalogSubject("CSE326", "Internet Programming", 2),
    catalogSubject(
      "ECE131",
      "Basic Electrical and Electronics Engineering",
      4,
    ),
    catalogSubject("ECE181", "Introduction to Python", 2),
    catalogSubject("INT108", "Python Programming", 4),
    catalogSubject("MTH165", "Mathematics for Engineers", 4),
    catalogSubject("MTH174", "Engineering Mathematics", 4),
  ],
  "2": [
    catalogSubject("CSE101", "Computer Programming", 4),
    catalogSubject("CSE121", "Orientation to Computing-II", 2),
    catalogSubject("CSE320", "Software Engineering", 3),
    catalogSubject("INT306", "Database Management Systems", 4),
    catalogSubject("MTH166", "Differential Equations and Vector Calculus", 4),
    catalogSubject("MTH401", "Discrete Mathematics", 4),
  ],
  "4": subjects,
};
