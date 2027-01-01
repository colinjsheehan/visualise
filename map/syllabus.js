// The Cambridge 9618 syllabus (2027 to 2029): 20 sections, and the topics in each, in our own words.
// A topic is [id, name, what you need to be able to do]. The id is also its address: map/#binary-search.

const PARTS = {
  "1 Information representation": {
    "1.1 Data representation": [
      ["number-bases", "Number bases", "Convert between binary, denary and hexadecimal, say where hexadecimal is used, and tell kibi from kilo."],
      ["twos-complement", "Two's complement", "Store negative integers in one's and two's complement, add and subtract in binary, and spot an overflow."],
      ["bcd", "BCD", "Convert to and from Binary Coded Decimal and say where it is used."],
      ["characters", "Character sets", "Explain how text is stored as binary using ASCII, extended ASCII and Unicode."],
    ],
    "1.2 Multimedia": [
      ["bitmaps", "Bitmap images", "Explain how a bitmap is stored and work out its file size from the resolution and colour depth."],
      ["vectors", "Vector graphics", "Explain drawing objects, properties and the drawing list, and choose between a vector and a bitmap."],
      ["sound", "Sound", "Explain sampling, and how the sampling rate and resolution change the accuracy and the file size."],
    ],
    "1.3 Compression": [["compression", "Compression", "Choose lossy or lossless compression for a file, and use run-length encoding."]],
  },
  "2 Communication": {
    "2.1 Networks, including the internet": [
      ["lan-wan", "LANs and WANs", "Describe a LAN and a WAN, and say what networking the devices gives you."],
      ["network-models", "Client-server and peer-to-peer", "Compare the two models, and thin and thick clients, and choose one for a situation."],
      ["topologies", "Topologies", "Describe bus, star, mesh and hybrid networks and how a packet crosses each one."],
      ["cloud", "Cloud computing", "Explain public and private clouds, with benefits and drawbacks."],
      ["cables-wireless", "Wired and wireless", "Compare copper, fibre-optic, radio, microwave and satellite links."],
      ["network-hardware", "Network hardware", "Say what a switch, router, NIC, WAP, bridge, repeater and modem each do."],
      ["ethernet", "Ethernet", "Explain how CSMA/CD detects a collision and what happens next."],
      ["bit-streaming", "Bit streaming", "Compare real-time and on-demand streaming, and say why the bit rate matters."],
      ["ip-addresses", "IP addresses", "Compare IPv4 with IPv6, public with private and static with dynamic, and explain subnetting."],
      ["dns", "URLs and DNS", "Explain how a URL finds a web page, what the DNS does, and how the web differs from the internet."],
    ],
  },
  "3 Hardware": {
    "3.1 Computers and their components": [
      ["devices", "Hardware devices", "Describe how printers, disks, touchscreens, microphones, speakers and headsets work."],
      ["embedded", "Embedded systems", "Say what an embedded system is, with benefits and drawbacks."],
      ["buffers", "Buffers", "Explain why data waits in a buffer between a fast device and a slow one."],
      ["ram-rom", "RAM and ROM", "Compare RAM with ROM, SRAM with DRAM, and the three programmable kinds of ROM."],
      ["control", "Monitoring and control", "Tell monitoring from control, and explain sensors, actuators and feedback."],
    ],
    "3.2 Logic gates and logic circuits": [["gates", "Logic gates and circuits", "Move between a problem statement, a logic expression, a circuit and a truth table."]],
  },
  "4 Processor fundamentals": {
    "4.1 CPU architecture": [
      ["registers", "Von Neumann and registers", "Explain the stored program idea and the job of each register, the ALU, the CU and the clock."],
      ["buses", "Buses and ports", "Say what travels on the address, data and control buses, and what USB, HDMI and VGA connect."],
      ["cpu-speed", "CPU performance", "Explain how cores, clock speed, cache and bus width change the speed."],
      ["fetch-execute", "Fetch-execute cycle", "Describe each stage in order, using register transfer notation."],
      ["interrupts", "Interrupts", "Say what causes an interrupt, when it is noticed and how it is dealt with."],
    ],
    "4.2 Assembly language": [
      ["assembly", "Assembly language", "Trace and write short programs using the Cambridge instruction set."],
      ["two-pass", "Two-pass assembler", "Show what the assembler does on its first pass and on its second."],
      ["addressing", "Addressing modes", "Use immediate, direct, indirect, indexed and relative addressing."],
    ],
    "4.3 Bit manipulation": [
      ["shifts", "Binary shifts", "Carry out logical, arithmetic and cyclic shifts, left and right."],
      ["masking", "Bit masking", "Use AND, OR and XOR with a mask to test, set or clear one bit."],
    ],
  },
  "5 System software": {
    "5.1 Operating systems": [
      ["os-tasks", "What an OS does", "Explain how the OS manages memory, files, security, hardware and processes."],
      ["utilities", "Utility software", "Say what each utility is for, from the disk formatter to the back-up."],
      ["libraries", "Program libraries", "Give the benefits of building software from library files, including DLLs."],
    ],
    "5.2 Language translators": [
      ["translators", "Compilers and interpreters", "Compare a compiler, an interpreter and an assembler, and say when to use each."],
      ["ide", "IDEs", "Describe what an IDE offers for coding, finding errors, presentation and debugging."],
    ],
  },
  "6 Security, privacy and data integrity": {
    "6.1 Data security": [
      ["security", "Protecting data", "Tell security, privacy and integrity apart, and describe the measures that protect data and systems."],
      ["threats", "Threats", "Explain malware, hackers, phishing and pharming, and how to reduce each risk."],
    ],
    "6.2 Data integrity": [
      ["validation", "Validation", "Choose and describe a check: range, format, length, presence, existence, limit or check digit."],
      ["verification", "Verification", "Use a visual check or double entry on entry, and parity or a checksum on transfer."],
    ],
  },
  "7 Ethics and ownership": {
    "7.1 Ethics and ownership": [
      ["ethics", "Acting ethically", "Say how a professional should act, and why people join the BCS or the IEEE."],
      ["licences", "Copyright and licences", "Choose between free, open source, shareware and commercial licences."],
      ["ai-impact", "The impact of AI", "Discuss what AI is used for, and its social, economic and environmental effects."],
    ],
  },
  "8 Databases": {
    "8.1 Database concepts": [
      ["relational", "Relational databases", "Use the vocabulary of tables and keys, and say what is wrong with a file-based approach."],
      ["er-diagrams", "E-R diagrams", "Draw the relationships between the tables of a database."],
      ["normalisation", "Normalisation", "Take data to first, second and third normal form and explain each step."],
    ],
    "8.2 Database management systems": [["dbms", "What a DBMS does", "Describe the data dictionary, logical schema, developer interface and query processor."]],
    "8.3 SQL": [
      ["sql-ddl", "SQL to build tables", "Create and change tables, with data types, primary keys and foreign keys."],
      ["sql-dml", "SQL to use data", "Write queries on one or two tables, and insert, update and delete records."],
    ],
  },
  "9 Algorithm design and problem-solving": {
    "9.1 Computational thinking skills": [
      ["abstraction", "Abstraction", "Keep only the details that a problem needs, and say why that helps."],
      ["decomposition", "Decomposition", "Break a problem into smaller ones that become procedures and functions."],
    ],
    "9.2 Algorithms": [
      ["algorithms", "Writing algorithms", "Move between structured English, a flowchart and pseudocode, with an identifier table."],
      ["refinement", "Stepwise refinement", "Add detail step by step until each step can be programmed."],
    ],
  },
  "10 Data types and structures": {
    "10.1 Data types and records": [
      ["data-types", "Data types", "Choose the right type for each piece of data."],
      ["records", "Records", "Define a record type, then save data to it and read data from it."],
    ],
    "10.2 Arrays": [["arrays", "Arrays", "Choose, declare and process 1D and 2D arrays."]],
    "10.3 Files": [["text-files", "Text files", "Say why files are needed, then read, write and append lines in pseudocode."]],
    "10.4 Introduction to abstract data types": [["adt", "What an ADT is", "Describe a stack, a queue and a linked list, choose one, and show how an array can hold it."]],
  },
  "11 Programming": {
    "11.1 Programming basics": [
      ["basics", "Variables and expressions", "Declare, assign, input and output, and use arithmetic and logical operators."],
      ["functions-given", "Built-in functions", "Use the string and number functions given in the insert."],
    ],
    "11.2 Constructs": [
      ["selection", "Selection", "Write IF statements, nested IFs and CASE structures."],
      ["iteration", "Iteration", "Write all three kinds of loop, and say why one suits a problem best."],
    ],
    "11.3 Structured programming": [
      ["subroutines", "Procedures and functions", "Define and call both, and say when each one is the right choice."],
      ["parameters", "Parameters", "Pass data by value or by reference, and know what each does to the original."],
    ],
  },
  "12 Software development": {
    "12.1 Program development life cycle": [["life-cycles", "Life cycles", "Compare waterfall, iterative and RAD, and describe each stage."]],
    "12.2 Program design": [
      ["structure-charts", "Structure charts", "Draw modules with their parameters, and write pseudocode from a chart."],
      ["state-transition", "State-transition diagrams", "Show the states of a system and what moves it from one to the next."],
    ],
    "12.3 Testing and maintenance": [
      ["errors", "Errors", "Find, name and correct syntax, logic and run-time errors."],
      ["testing", "Testing", "Choose a testing method, and normal, abnormal and boundary data, for a test plan."],
      ["maintenance", "Maintenance", "Tell perfective, adaptive and corrective maintenance apart, and change an existing program."],
    ],
  },
  "13 Data representation": {
    "13.1 User-defined data types": [["user-types", "User-defined types", "Define enumerated, pointer, set, record and class types, and say why they are needed."]],
    "13.2 File organisation and access": [
      ["file-organisation", "File organisation and access", "Compare serial, sequential and random files, and sequential and direct access."],
      ["hashing", "Hashing", "Use a hashing algorithm to find a record, and deal with a collision."],
    ],
    "13.3 Floating-point numbers": [
      ["floating-point", "Floating-point numbers", "Convert to and from a mantissa and an exponent, and say what changing their sizes does."],
      ["normalised", "Normalised form", "Normalise a floating-point number and say why it is done."],
      ["rounding", "Rounding, overflow and underflow", "Explain why some real numbers can only be stored approximately."],
    ],
  },
  "14 Communication and internet technologies": {
    "14.1 Protocols": [
      ["tcp-ip", "The TCP/IP stack", "Say why protocols are needed and what each of the four layers does."],
      ["protocols", "Application protocols", "Say what HTTP, FTP, POP3, IMAP, SMTP and BitTorrent are for."],
    ],
    "14.2 Circuit and packet switching": [
      ["circuit-switching", "Circuit switching", "Describe it, with benefits, drawbacks and where it is used."],
      ["packet-switching", "Packet switching", "Describe how packets cross a network, and what a router does."],
    ],
  },
  "15 Hardware and virtual machines": {
    "15.1 Processors and virtual machines": [
      ["risc-cisc", "RISC and CISC", "Compare the two kinds of processor, including how they handle interrupts."],
      ["pipelining", "Pipelining", "Show how instructions overlap, and why RISC processors need registers for it."],
      ["parallel", "Parallel processing", "Describe SISD, SIMD, MISD and MIMD, and massively parallel computers."],
      ["virtual-machines", "Virtual machines", "Explain what a virtual machine is for, with benefits and limitations."],
    ],
    "15.2 Boolean algebra and logic circuits": [
      ["adders", "Half and full adders", "Draw both adders and complete their truth tables."],
      ["flip-flops", "Flip-flops", "Draw SR and JK flip-flops, complete their truth tables and say what they store."],
      ["boolean-algebra", "Boolean algebra", "Simplify an expression, using De Morgan's laws."],
      ["k-maps", "Karnaugh maps", "Group the 1s to find the simplest expression."],
    ],
  },
  "16 System software": {
    "16.1 Purposes of an operating system": [
      ["os-resources", "Making the most of resources", "Explain how the OS keeps the CPU busy and hides the hardware from the user."],
      ["process-states", "Processes and the kernel", "Describe running, ready and blocked, and how the kernel handles an interrupt."],
      ["scheduling", "Scheduling", "Describe round robin, shortest job first, first come first served and shortest remaining time."],
      ["virtual-memory", "Virtual memory", "Explain paging, segmentation, page replacement and disk thrashing."],
    ],
    "16.2 Translation software": [
      ["compilation", "Stages of compilation", "Describe lexical analysis, syntax analysis, code generation and optimisation, and how an interpreter differs."],
      ["bnf", "BNF and syntax diagrams", "Read and write the grammar of a language both ways."],
      ["rpn", "Reverse Polish Notation", "Convert infix to RPN and back, and evaluate RPN on a stack."],
    ],
  },
  "17 Security": {
    "17.1 Encryption and digital certificates": [
      ["encryption", "Encryption", "Compare symmetric and asymmetric keys, and say which key does what."],
      ["quantum", "Quantum cryptography", "Give its purpose, benefits and drawbacks."],
      ["tls", "SSL and TLS", "Say what they are for and how a client and server set up a session."],
      ["certificates", "Certificates and signatures", "Explain how a digital certificate is obtained and used to sign a message."],
    ],
  },
  "18 Artificial intelligence": {
    "18.1 Artificial intelligence": [
      ["graphs", "Graphs", "Describe the structure of a graph and what it is for in AI."],
      ["dijkstra", "Dijkstra's algorithm", "Find the shortest path and show your working. You won't be asked to code it."],
      ["a-star", "A* algorithm", "Use a heuristic to find the shortest path and show your working. You won't be asked to code it."],
      ["neural-networks", "Neural networks", "Describe the layers and weights, and how they let a machine learn."],
      ["machine-learning", "Machine learning", "Compare supervised, unsupervised, reinforcement and deep learning."],
      ["back-propagation", "Back propagation and regression", "Explain how an error is used to improve a model."],
    ],
  },
  "19 Computational thinking and problem-solving": {
    "19.1 Algorithms": [
      ["linear-search", "Linear search", "Write one, and say how it compares with a binary search."],
      ["binary-search", "Binary search", "Write one, say what must be true of the data first, and how it copes with more items."],
      ["insertion-sort", "Insertion sort", "Write one, trace it, and say how the starting order changes the work."],
      ["bubble-sort", "Bubble sort", "Write one that stops early, trace it, and say how the starting order changes the work."],
      ["stacks", "Stacks", "Write push and pop, and check for full and empty."],
      ["queues", "Queues", "Write enqueue and dequeue, including for a circular queue."],
      ["linked-lists", "Linked lists", "Write the code to find, insert and delete an item by changing pointers."],
      ["binary-trees", "Binary trees", "Write the code to find and insert an item, and to visit every node."],
      ["adt-from-adt", "Dictionaries and building ADTs", "Describe a dictionary, and build one ADT from another or from built-in types."],
      ["big-o", "Big O", "Compare algorithms by the time and memory they use."],
    ],
    "19.2 Recursion": [
      ["recursion", "Recursion", "Write and trace a recursive algorithm, and say when recursion is worth using."],
      ["unwinding", "The stack and unwinding", "Explain what the compiler stores at each call and how the calls unwind."],
    ],
  },
  "20 Further programming": {
    "20.1 Programming paradigms": [
      ["paradigms", "Paradigms", "Say what a paradigm is and describe an imperative language."],
      ["low-level", "Low-level programming", "Write low-level code that uses each addressing mode."],
      ["oop", "Object-oriented programming", "Design classes and write them, with inheritance, polymorphism and encapsulation."],
      ["declarative", "Declarative programming", "Write facts and rules, and work out what satisfies a goal."],
    ],
    "20.2 File processing and exception handling": [
      ["file-processing", "File processing", "Read and write records in serial, sequential and random files."],
      ["exceptions", "Exception handling", "Say what an exception is, when to handle one, and write the code."],
    ],
  },
};

// Which papers examine a section.
const papers = (n) => (n <= 8 ? [1] : n <= 12 ? [2] : n <= 18 ? [3] : [3, 4]);

export const sections = Object.entries(PARTS).map(([title, parts]) => {
  const n = parseInt(title, 10);
  return {
    n, name: title.replace(/^\d+ /, ""), papers: papers(n),
    parts: Object.entries(parts).map(([part, topics]) => ({ name: part, topics: topics.map(([id]) => id) })),
  };
});
export const topics = new Map(Object.entries(PARTS).flatMap(([title, parts]) => Object.entries(parts).flatMap(([part, all]) =>
  all.map(([id, name, need]) => [id, { id, name, need, part, section: parseInt(title, 10) }]))));

// "Learn this first": each line is a topic, then the topics it leads to.
export const leadsTo = {
  "number-bases": ["twos-complement", "bcd", "assembly", "ip-addresses"],
  "twos-complement": ["floating-point", "shifts"],
  "characters": ["functions-given"],
  "bitmaps": ["compression"], "sound": ["compression"],
  "lan-wan": ["tcp-ip"], "ip-addresses": ["dns"], "network-hardware": ["packet-switching"],
  "gates": ["adders", "flip-flops", "boolean-algebra", "masking"],
  "registers": ["fetch-execute", "addressing", "risc-cisc"], "buses": ["fetch-execute"],
  "fetch-execute": ["interrupts", "pipelining"], "interrupts": ["process-states"],
  "assembly": ["low-level", "two-pass"], "addressing": ["low-level"], "shifts": ["masking"],
  "os-tasks": ["os-resources"], "translators": ["compilation"], "security": ["encryption"],
  "relational": ["er-diagrams", "normalisation", "sql-ddl"], "sql-ddl": ["sql-dml"],
  "abstraction": ["oop", "adt"], "decomposition": ["refinement", "structure-charts", "subroutines"],
  "data-types": ["records", "arrays"], "records": ["user-types", "file-processing", "oop"],
  "arrays": ["linear-search", "bubble-sort", "stacks", "queues", "linked-lists"],
  "text-files": ["file-organisation", "exceptions"], "adt": ["stacks", "queues", "linked-lists"],
  "iteration": ["arrays", "linear-search"], "selection": ["iteration"], "basics": ["selection"],
  "subroutines": ["parameters", "recursion"], "parameters": ["insertion-sort"],
  "file-organisation": ["hashing", "file-processing"],
  "floating-point": ["normalised", "rounding"],
  "tcp-ip": ["protocols"], "circuit-switching": ["packet-switching"],
  "adders": ["boolean-algebra"],
  "boolean-algebra": ["k-maps"], "risc-cisc": ["pipelining"],
  "process-states": ["scheduling"], "compilation": ["bnf"],
  "encryption": ["certificates", "quantum"], "certificates": ["tls"],
  "graphs": ["dijkstra", "neural-networks"], "dijkstra": ["a-star"],
  "neural-networks": ["machine-learning", "back-propagation"],
  "linear-search": ["binary-search", "big-o"], "binary-search": ["big-o", "binary-trees"],
  "bubble-sort": ["insertion-sort", "big-o"], "insertion-sort": ["big-o"],
  "stacks": ["rpn", "unwinding", "adt-from-adt"], "queues": ["scheduling", "adt-from-adt"],
  "linked-lists": ["binary-trees", "adt-from-adt"],
  "recursion": ["unwinding", "binary-trees", "bnf"],
  "paradigms": ["oop", "declarative"],
};
export const comesAfter = (id) => Object.keys(leadsTo).filter((from) => leadsTo[from].includes(id));
