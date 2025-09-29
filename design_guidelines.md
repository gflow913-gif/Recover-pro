# Discord Bot Management Dashboard Design Guidelines

## Design Approach
**Selected Approach**: Design System (Material Design)
**Justification**: This is a utility-focused administrative interface for Discord bot management, prioritizing functionality, clear information hierarchy, and efficient workflows over visual appeal.

## Core Design Elements

### Color Palette
**Dark Mode Primary** (matching Discord's aesthetic):
- Background: 220 13% 9% (deep dark blue-gray)
- Surface: 220 13% 14% (elevated dark surfaces)
- Primary: 235 86% 65% (Discord-inspired blue)
- Accent: 139 84% 77% (success green for positive actions)
- Warning: 38 92% 50% (orange for ban/destructive actions)
- Text Primary: 210 40% 98% (near white)
- Text Secondary: 215 20% 65% (muted gray)

### Typography
- **Primary Font**: Inter (via Google Fonts CDN)
- **Monospace**: JetBrains Mono (for IDs, logs)
- **Hierarchy**: Use font-medium for headings, font-normal for body, font-mono for technical data

### Layout System
**Spacing Units**: Consistent use of Tailwind units 2, 4, 6, 8, 12, 16
- Small elements: p-2, m-2
- Standard spacing: p-4, gap-4
- Section spacing: p-6, mb-8
- Large containers: p-8, gap-12
- Major sections: mb-16

### Component Library

**Navigation**
- Left sidebar with collapsible menu
- Dark theme with subtle hover states
- Clear section dividers

**Core Components**
- **Action Cards**: For ban operations, DM campaigns
- **Data Tables**: User lists with ID display, status indicators
- **Form Controls**: Bot configuration, message templates
- **Status Indicators**: Online/offline bot status, operation progress
- **Log Display**: Scrollable activity feed with timestamps

**Interactive Elements**
- **Primary Buttons**: High-contrast for critical actions (ban operations)
- **Secondary Buttons**: Muted styling for configuration
- **Danger Buttons**: Clear warning styling for destructive actions
- **Icon Integration**: Heroicons for consistent iconography

### Key Interface Sections

1. **Dashboard Overview**
   - Bot status indicator
   - Recent activity summary
   - Quick action buttons

2. **User Management**
   - Server member list with ID display
   - Bulk selection interface
   - Ban status tracking

3. **Message Center**
   - DM template editor
   - Recipient list management
   - Delivery status monitoring

4. **Configuration**
   - Bot permissions setup
   - Server selection interface
   - Safety confirmations for destructive actions

### Accessibility & Safety
- High contrast ratios for all text
- Clear confirmation dialogs for ban operations
- Loading states for async operations
- Error messaging with clear recovery paths
- Keyboard navigation support

## Layout Philosophy
Focus on clear information hierarchy with generous whitespace, logical grouping of related functions, and prominent safety measures for destructive operations. The interface should feel familiar to Discord users while maintaining professional administrative tool standards.