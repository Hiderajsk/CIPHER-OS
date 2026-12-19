# 🖥️ CIPHER OS
### Interactive Cryptography and Cybersecurity Simulation Environment

**Explore. Understand. Experiment. Secure.**

[![Project](https://img.shields.io/badge/Project-CIPHER--OS-00D9FF)](https://github.com/)
[![Domain](https://img.shields.io/badge/Domain-Cybersecurity-00C853)](https://github.com/)
[![Platform](https://img.shields.io/badge/Platform-Web--Based-7C4DFF)](https://github.com/)
[![Team](https://img.shields.io/badge/Team-APEX-FF6D00)](https://github.com/)

---

## 📌 About the Project

**CIPHER OS** is an interactive, browser-based cybersecurity workstation developed to make cryptography and cybersecurity concepts easier to understand through visual simulations and practical experimentation.

Understanding cryptographic algorithms and cybersecurity techniques through theoretical explanations alone can be challenging. CIPHER OS addresses this problem by bringing multiple cybersecurity applications together in a single virtual environment.

The platform provides an operating-system-inspired desktop interface through which users can explore different cybersecurity modules, observe algorithm execution step by step, and experiment with their own inputs and files.

The project combines theoretical explanations, interactive algorithm visualizations, and practical implementations in one environment.

## 🎯 Project Objectives

- Develop an interactive browser-based cybersecurity workstation.
- Visualize the internal working of cryptographic algorithms.
- Provide practical implementations of selected cybersecurity techniques.
- Connect theoretical concepts with real-world applications.
- Provide an integrated environment for learning and experimentation.
- Use C++ and WebAssembly for selected algorithm implementations.
- Develop a modular and extensible cybersecurity learning platform.

## 🛡️ Major Modules

CIPHER OS consists of five major cybersecurity applications.

Each application provides two modes:

- **How It Works:** Step-by-step visualization and explanation of the underlying algorithm or security technique.
- **Try It Yourself:** Practical implementation that allows users to perform operations using their own inputs and files.

### 1. 🖼️ Image Steganography

Learn how secret information can be hidden inside digital images using the Least Significant Bit (LSB) technique.

**How It Works**
- RGB pixel representation.
- Text-to-binary conversion.
- Least Significant Bit identification.
- Secret message embedding.
- Pixel modification visualization.
- Message extraction process.

**Try It Yourself**
- Upload an image.
- Enter a secret message.
- Embed the message inside the image.
- Generate and download the resulting image.
- Extract hidden messages from steganographic images.

### 2. ⚙️ Enigma Machine Simulator

Explore the historical Enigma encryption machine and understand its rotor-based encryption mechanism.

**How It Works**
- Keyboard and plugboard visualization.
- Rotor movement.
- Reflector mechanism.
- Forward and reverse signal traversal.
- Character-by-character encryption.

**Try It Yourself**
- Enter plaintext or ciphertext.
- Configure rotors and reflector.
- Set initial rotor positions.
- Configure ring settings and plugboard.
- Encrypt and decrypt messages.

*This module is intended for historical and educational purposes, not modern secure communication.*

### 3. 🔏 Digital Signature System

Understand how digital signatures help verify document authenticity and integrity.

**How It Works**
- SHA-256 hashing.
- Message digest generation.
- Private-key signing.
- Public-key verification.
- Document tampering demonstration.

**Try It Yourself**
- Generate public and private key pairs.
- Upload a document.
- Generate its digital signature.
- Export the signature and public key.
- Verify document signatures.
- Observe successful and unsuccessful verification.

### 4. 🔐 AES File Encryption

Explore the Advanced Encryption Standard (AES) and understand how files can be protected through encryption.

**How It Works**
- AES block structure.
- 4 × 4 state matrix.
- SubBytes.
- ShiftRows.
- MixColumns.
- AddRoundKey.
- Intermediate encryption states.
- AES-128, AES-192 and AES-256.

**Try It Yourself**
- Upload a file.
- Enter an encryption password.
- Encrypt files using AES-256-GCM.
- Download encrypted files.
- Decrypt files using the correct password.
- Download the original decrypted file.

The practical implementation uses PBKDF2 for password-based key derivation.

### 5. 📱 Malicious QR Code Inspector

Inspect QR codes, extract their contents and identify potentially suspicious characteristics.

**How It Works**
- QR code decoding.
- Encoded information extraction.
- Content classification.
- URL parsing and domain inspection.
- Suspicious indicator identification.
- Explainable risk assessment.

**Try It Yourself**
- Upload a QR code image.
- Decode its contents.
- Identify text or URL information.
- Inspect extracted URLs.
- Analyze potentially suspicious characteristics.
- Generate an inspection report.

*The QR Inspector uses heuristic analysis and does not guarantee that a URL is safe.*

## 🛠️ Technologies Used

| Technology | Application |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling, animations and interface |
| JavaScript | Application logic and interaction |
| C++ | Selected algorithm implementations |
| WebAssembly | Browser execution of compiled C++ modules |
| Emscripten | C++ to WebAssembly compilation |
| Web Crypto API | Cryptographic operations |
| Canvas API | Image and pixel processing |
| Git & GitHub | Version control and collaboration |

### Cryptographic Technologies

- AES-256-GCM
- PBKDF2
- SHA-256
- RSA-PSS
- ECDSA

## 🖥️ User Interface

CIPHER OS features a virtual cybersecurity workstation rather than a conventional website layout.

The interface includes:

- Animated boot screen.
- Virtual desktop environment.
- Application launcher.
- Movable application windows.
- Interactive terminal windows.
- Digital rain background effects.
- System information panels.
- Navigation and taskbar.
- Cybersecurity-themed visual elements.

The design follows a retro hacker-inspired visual style with a dark interface and neon accents.

## 📂 Project Structure

```text
CIPHER-OS/
│
├── index.html
├── README.md
├── LICENSE
├── package.json
│
├── assets/
│   ├── css/
│   ├── fonts/
│   ├── images/
│   └── audio/
│
├── pages/
│   ├── steganography/
│   ├── enigma/
│   ├── digital-signature/
│   ├── aes/
│   └── qr-inspector/
│
├── js/
│   ├── core/
│   ├── steganography/
│   ├── enigma/
│   ├── digital-signature/
│   ├── aes/
│   └── qr-inspector/
│
├── cpp/
│   ├── steganography/
│   └── enigma/
│
├── wasm/
│   ├── steganography/
│   └── enigma/
│
├── docs/
│   ├── SRS.md
│   ├── architecture.md
│   ├── algorithms.md
│   ├── database-design.md
│   ├── test-cases.md
│   └── user-manual.md
│
└── tests/
```

## 🚀 Getting Started

### Prerequisites

- A modern web browser.
- Git.
- Python 3 or another local HTTP server.

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/YOUR-USERNAME/CIPHER-OS.git
```

**2. Navigate to the project directory**

```bash
cd CIPHER-OS
```

**3. Start a local HTTP server**

```bash
python3 -m http.server 8080
```

**4. Open the application**

Visit:

```text
http://localhost:8080
```

The project should be accessed through an HTTP server rather than directly opening the HTML file, particularly for WebAssembly and browser API functionality.

## 👥 Development Team

**Team Name: APEX**

**College:** Gaya College of Engineering, Gaya  
**Degree:** Bachelor of Technology (B.Tech)  
**Branch:** Computer Science and Engineering  
**Project Domain:** Cybersecurity and Ethical Hacking  
**Project Duration:** 7th and 8th Semester

**Project Mentor / Guide:** Dr. Pratik Ranjan  
Head of Department, Computer Science and Engineering  
Gaya College of Engineering, Gaya

### Team Members and Responsibilities

#### 1. Saksham Kumar — Project Leader

**7th Semester**
- Overall project architecture.
- Virtual desktop environment development.
- Development of all six initial Home/selection pages.
- AES Simulation.
- AES Practical Application.
- Project integration and coordination.

**8th Semester**
- Project deployment.
- Final project integration.
- Coordination of testing and project completion.

GitHub: To be added.

#### 2. Vishnu Priya — Team Member

**7th Semester**
- QR Inspector Simulation.
- QR Inspector Practical Application.

**8th Semester**
- Enigma Simulation.
- Enigma Practical Application.

GitHub: To be added.

#### 3. Raj Verma — Team Member

**7th Semester**
- Steganography Simulation.
- Steganography Practical Application.

**8th Semester**
- Digital Signature Simulation.
- Digital Signature Practical Application.

GitHub: To be added.

### Joint Responsibilities

All three team members participate in:

- Final integration testing.
- Functional verification.
- Debugging.
- Performance testing.
- Documentation.
- Final project preparation and demonstration.

## 📚 Project Documentation

Additional technical documentation is available in the `docs/` directory.

| Document | Description |
|---|---|
| SRS | Software Requirements Specification |
| Architecture | System architecture and design |
| Algorithms | Algorithm explanations |
| Database Design | Database design documentation |
| Test Cases | Testing documentation |
| User Manual | Application usage guide |

## 🔮 Future Enhancements

- Additional cryptographic algorithms.
- More cybersecurity simulation modules.
- Improved interactive visualizations.
- Advanced QR threat-intelligence integration.
- Additional security analysis utilities.
- Enhanced accessibility and browser compatibility.

## ⚠️ Disclaimer

CIPHER OS is an educational project developed for learning, demonstration and experimentation.

It is not intended to replace professional cybersecurity tools or provide guarantees of production-grade security.

The Enigma simulator demonstrates a historical encryption system and must not be used for securing modern communications.

## 📜 License

The licensing terms will be finalized jointly by the project contributors. A license file will be added after agreement among the team members.

---

## 💻 Developed by Team APEX

**Saksham Kumar | Vishnu Priya | Raj Verma**

Gaya College of Engineering, Gaya

*Explore. Understand. Experiment. Secure.*