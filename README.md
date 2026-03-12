# 🛡️ AI Sentinel Antivirus

AI Sentinel Antivirus is a powerful, modern, and user-friendly desktop cybersecurity application designed to protect your Windows system from various digital threats. Built with a sleek, futuristic interface, it provides real-time protection, comprehensive scanning capabilities, and robust threat management.

![Home Page](screenshots/1.%20Home%20Page.png)

## ✨ Key Features

- **🚀 Multiple Scan Modes**:
  - **Quick Scan**: Rapidly checks critical system areas.
  - **Full Scan**: Comprehensive analysis of all files and directories.
  - **Custom Scan**: Allows users to select specific folders for inspection.
  - **Device Scan**: One-click scanning for connected drives and USBs.
- **🛡️ Real-Time Protection**: Continuous monitoring of system activity to block threats as they appear.
- **🌐 Network Protection**: Guards against malicious websites and online threats.
- **📷 Hardware Security**: Protects your Webcam and USB ports from unauthorized access.
- **📦 Quarantine Management**: Safely isolates suspicious files with options to restore or permanently delete.
- **📊 Detailed Scan Reports**: Provides clear insights into scan results and detected threats.
- **🔔 Instant Notifications**: Real-time alerts via Windows Notification system.

## 🛠️ Technical Stack

- **Framework**: [Electron](https://www.electronjs.org/) (Desktop Application Framework)
- **Frontend**: [React](https://reactjs.org/) with [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) for a premium, responsive UI
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Backend Utilities**: Node.js `fs` and `path` for file system operations
- **State Management**: React Hooks (useState, useEffect)
- **Routing**: React Router DOM

---

## 🚀 Getting Started

Follow these instructions to get a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

Make sure you have [Node.js](https://nodejs.org/) installed on your system.

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd Anti2
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run electron-dev
   ```

This command will concurrently start the Vite development server and the Electron application.

---

## 📸 Guided Tour

### Dashboard
The central hub for system security overview and quick actions.
![Dashboard](screenshots/1.%20Home%20Page.png)

### Scanning Options
Choose the scan level that fits your needs.
![Full Scan](screenshots/2.%20Full%20Scan.png)
![Custom Scan](screenshots/3.%20Custom%20Scan.png)
![Device Scan](screenshots/4.%20Device%20Scan.png)

### Protection Modules
Dedicated protection for various system components.
![Protection](screenshots/5.%20Protection%20page.png)
![Real-Time](screenshots/6.%20Real-Time%20Protection.png)
![Net Protection](screenshots/7.%20Net%20Protection.png)
![Webcam Protection](screenshots/8.%20Webcam%20Protection.png)
![USB Protection](screenshots/9.%20USB%20Protection.png)

### Scan Results & Notifications
Clean and actionable results when a threat is detected.
![Result](screenshots/10.%20Result.png)
![Notification](screenshots/11.Windows%20Notification.png)

---

## 📁 Project Structure

```text
Anti2/
├── electron/          # Main process logic
├── scanner/           # File scanning engine
├── security/          # Security-related modules
├── src/               # React frontend source code
│   ├── components/    # Reusable UI components
│   ├── pages/         # Application pages
│   └── assets/        # Styles and static assets
├── screenshots/       # Project UI screenshots
├── database/          # Local metadata storage
├── quarantine/        # Isolated threat storage
├── package.json       # Project dependencies and scripts
└── vite.config.js     # Tooling configuration
```

## 🗺️ Future Roadmap

- [ ] AI-assisted heuristic analysis for unknown threats.
- [ ] Cloud-based virus definition updates.
- [ ] Performance optimization for large-scale file systems.
- [ ] Multi-platform support (macOS and Linux).

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

Created with ❤️ by the **AI Sentinel Team**.
