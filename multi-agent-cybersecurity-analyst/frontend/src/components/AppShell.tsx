import { Box, Button, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Stack, Toolbar, Tooltip, Typography } from "@mui/material";
import { Activity, Bot, Gauge, LogOut, Menu, Search, Settings, ShieldAlert, UploadCloud } from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";

const drawerWidth = 268;

const navItems = [
  { label: "Overview", path: "/", icon: Gauge },
  { label: "Incidents", path: "/incidents", icon: ShieldAlert },
  { label: "Threat Intel", path: "/threat-intelligence", icon: Activity },
  { label: "Log Explorer", path: "/logs", icon: Search },
  { label: "AI Chat", path: "/chat", icon: Bot },
  { label: "Settings", path: "/settings", icon: Settings }
];

interface AppShellProps {
  onLogout: () => void;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}

export function AppShell({ onLogout, mobileOpen, onToggleMobile }: AppShellProps) {
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem("cyber-user") || "{}") as { email?: string; role?: string };

  const drawer = (
    <Stack sx={{ height: "100%" }}>
      <Toolbar sx={{ px: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <ShieldAlert size={28} color="#006d77" />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle1" noWrap>
              Cyber Analyst
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              Multi-agent SOC
            </Typography>
          </Box>
        </Stack>
      </Toolbar>
      <Divider />
      <List sx={{ px: 1, py: 1 }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const selected = location.pathname === item.path;
          return (
            <ListItemButton
              key={item.path}
              component={NavLink}
              to={item.path}
              selected={selected}
              sx={{ borderRadius: 1, mb: 0.5, minHeight: 44 }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <Icon size={20} />
              </ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ variant: "body2" }} />
            </ListItemButton>
          );
        })}
      </List>
      <Box sx={{ flex: 1 }} />
      <Divider />
      <Stack spacing={1.5} sx={{ p: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <UploadCloud size={18} color="#667085" />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" noWrap>
              {user.email || "local analyst"}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {user.role || "ANALYST"}
            </Typography>
          </Box>
        </Stack>
        <Button startIcon={<LogOut size={18} />} variant="outlined" color="inherit" onClick={onLogout}>
          Sign out
        </Button>
      </Stack>
    </Stack>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
      <Box component="nav" sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}>
        <Drawer variant="temporary" open={mobileOpen} onClose={onToggleMobile} ModalProps={{ keepMounted: true }} sx={{ display: { xs: "block", md: "none" } }}>
          {drawer}
        </Drawer>
        <Drawer variant="permanent" open sx={{ display: { xs: "none", md: "block" }, "& .MuiDrawer-paper": { width: drawerWidth, boxSizing: "border-box" } }}>
          {drawer}
        </Drawer>
      </Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Toolbar sx={{ display: { xs: "flex", md: "none" }, bgcolor: "background.paper", borderBottom: "1px solid #e4e7ec" }}>
          <Tooltip title="Open navigation">
            <IconButton onClick={onToggleMobile}>
              <Menu size={22} />
            </IconButton>
          </Tooltip>
          <Typography variant="subtitle1" sx={{ ml: 1 }}>
            Cyber Analyst
          </Typography>
        </Toolbar>
        <Box component="main" sx={{ p: { xs: 2, md: 3 }, maxWidth: 1480, mx: "auto" }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
