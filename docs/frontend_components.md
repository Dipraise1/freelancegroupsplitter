# Frontend Component Documentation

## Core Components

### 1. `ProjectCard`

Re-usable card component for displaying project summaries.

- **Props**: `id`, `name`, `description`, `budget`, `deadline`, `status`, `role`.
- **Usage**: Used in `Dashboard` to list projects in a grid.
- **Features**: Visual status indicators, role badge.

### 2. `WalletButton`

Custom wrapper around RainbowKit's ConnectButton.

- **Features**:
  - Shows "Connect Wallet" when disconnected.
  - Shows Network + Balance + Address when connected.
  - Handles "Wrong Network" state.

### 3. `MilestoneTimeline`

Vertical timeline component for tracking project progress.

- **Props**: `milestones[]`, `userRole`, `actions`.
- **Features**:
  - Visual status (Pending, In Review, Approved, Rejected).
  - Context-aware buttons (Approve/Reject for Client, Mark Complete for Freelancer).
  - Displays feedback for rejected milestones.

### 4. `PaymentSplitChart`

Pie chart visualization using Recharts.

- **Usage**: Displays distribution of project funds among freelancers.
- **Props**: `data` (name, value, color).

## Pages

### `/dashboard`

- Fetches `getUserProjects` and `getFreelancerProjects`.
- Merges lists and displays `ProjectCard` grid.
- Handles empty states and loading.

### `/create`

- multi-step form for Project creation.
- Client-side validation for:
  - 100% split sum.
  - Milestone amounts matching budget.
- Calls `createProject` contract function.

### `/project/[id]`

- Detailed view of a specific project.
- Shows funding status (Total vs Deposited vs Paid).
- Interactive Milestone Timeline.
- Payment Split visualization.
- Calls `depositFunds`, `approveMilestone`, etc.

### `/wallet`

- Shows `getFreelancerBalance` for the connected user.
- "Withdraw" button calling `withdrawBalance`.
- Transaction history info.
