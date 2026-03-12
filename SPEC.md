# AI Sentinel Antivirus - Desktop Application Specification

## Project Overview
- **Project Name**: AI Sentinel Antivirus
- **Type**: Desktop Security Application
- **Core Functionality**: A cybersecurity desktop antivirus application with file scanning, threat detection, and quarantine management
- **Target Users**: Windows users seeking system protection

## UI/UX Specification

### Layout Structure
- **Sidebar**: Fixed left sidebar (280px) with navigation
- **Main Content**: Right side content area with padding (24px)
- **Header**: Page title and action buttons in content area

### Visual Design

#### Color Palette
- **Primary**: #0ea5e9 (sky-500) - Main accent color
- **Secondary**: #1e293b (slate-800) - Sidebar background
- **Background**: #0f172a (slate-900) - Main background
- **Surface**: #1e293b (slate-800) - Cards/panels
- **Success**: #22c55e (green-500) - Safe status
- **Warning**: #f59e0b (amber-500) - Suspicious status
- **Danger**: #ef4444 (red-500) - Infected status
- **Text Primary**: #f8fafc (slate-50)
- **Text Secondary**: #94a3b8 (slate-400)

#### Typography
- **Font Family**: Inter, system-ui, sans-serif
- **Headings**: Bold, 24px-32px
- **Body**: Regular, 14px-16px
- **Small**: 12px

#### Spacing
- **Container Padding**: 24px
- **Card Padding**: 20px
- **Gap**: 16px

### Components
- **Navigation Items**: Icon + Label, hover state with background highlight
- **Drive Card**: Drive letter, total/free space, scan button
- **Progress Bar**: Animated with percentage and stats
- **Result Table**: File name, path, status with color coding
- **Action Buttons**: Primary (sky), Secondary (slate), Danger (red)
- **Stats Cards**: Icon + number + label format

### Pages
1. **Dashboard**: Overview stats, quick actions, recent activity
2. **Quick Scan**: Fast system scan (critical areas only)
3. **Full Scan**: Complete system scan
4. **Custom Scan**: User-selected folders
5. **Quarantine**: List of quarantined files with restore/delete options
6. **History**: Past scan history
7. **Threat Intelligence**: Security tips and info
8. **Settings**: App configuration

## Functionality Specification

### Core Features

#### Drive Detection
- Detect all available drives (C:\, D:\, E:\, etc.)
- Display drive letter, label, total/free space
- One-click scan initiation per drive

#### File Scanning Engine
- Recursive file scanning using Node.js fs/path
- Calculate SHA256 hashes for each file
- Detect suspicious extensions (.exe, .bat, .dll, .ps1, .vbs, .js, .cmd, .scr, .msi)
- Return scan results with file metadata

#### Quarantine System
- Move suspicious/infected files to app/quarantine/
- Store metadata in JSON database
- Restore original location
- Permanent deletion

#### Scan Progress
- Real-time progress bar
- Files scanned counter
- Current file being scanned
- Threats detected counter

#### Scan Results
- Table display: File Name, Path, Status
- Status: Safe (green), Suspicious (amber), Infected (red)

### IPC Communication
- `detectDrives()` - Returns array of drive objects
- `scanFolder(path)` - Scans specified folder
- `getQuarantinedFiles()` - Returns quarantine database
- `restoreFile(id)` - Restores file from quarantine
- `deleteQuarantinedFile(id)` - Permanently deletes

## Acceptance Criteria

### Must Work
- [ ] App launches as desktop window
- [ ] Sidebar navigation works between all pages
- [ ] Drive detection shows all system drives
- [ ] File scanning processes files and shows progress
- [ ] Suspicious files detected and reported
- [ ] Quarantine stores and manages infected files
- [ ] Scan results display in table format

### Visual Checkpoints
- [ ] Dark cybersecurity theme applied
- [ ] Icons display correctly (lucide-react)
- [ ] Progress bar animates during scan
- [ ] Status colors match threat level
- [ ] Responsive layout within window
