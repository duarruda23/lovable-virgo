import { LayoutDashboard, Clock, AlertTriangle, Users, Building2, LogOut, FileText, ChevronDown, KeyRound, TableProperties, Rocket } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useClients } from '@/hooks/use-virgo-data';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton,
  SidebarHeader, SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import logoVirgo from '@/assets/logo-virgo.png';

const simpleNavItems = [
  { title: 'Dashboard', url: '/', icon: LayoutDashboard },
  { title: 'Carga Horária', url: '/carga-horaria', icon: Clock },
  { title: 'Pendências', url: '/pendencias', icon: AlertTriangle },
  { title: 'TATA', url: '/tata', icon: TableProperties },
  { title: 'Onboarding', url: '/onboarding', icon: Rocket },
];

const adminItems = [
  { title: 'Clientes', url: '/clientes', icon: Building2 },
  { title: 'Acessos', url: '/acessos', icon: KeyRound },
  { title: 'Usuários', url: '/usuarios', icon: Users },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { isAdmin, profile, signOut } = useAuth();
  const location = useLocation();
  const { data: clients } = useClients();
  const isActive = (path: string) => location.pathname === path;
  const isDemandas = location.pathname.startsWith('/demandas');

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4 border-b border-border">
        <img src={logoVirgo} alt="Virgo" className={collapsed ? "h-8 object-contain" : "h-10 object-contain"} />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Principal</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {simpleNavItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={isActive(item.url)}>
                    <NavLink to={item.url} end>
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}

              {/* Demandas with client sub-menu */}
              <Collapsible defaultOpen={isDemandas} className="group/collapsible">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton isActive={isDemandas} className="justify-between">
                      <NavLink to="/demandas" end className="flex items-center gap-2 flex-1">
                        <FileText className="h-4 w-4" />
                        {!collapsed && <span>Demandas</span>}
                      </NavLink>
                      {!collapsed && (
                        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform group-data-[state=open]/collapsible:rotate-180" />
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton asChild isActive={location.pathname === '/demandas'}>
                            <NavLink to="/demandas" end>Todas</NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                        {clients?.map(c => (
                          <SidebarMenuSubItem key={c.id}>
                            <SidebarMenuSubButton asChild isActive={location.pathname === `/demandas/${c.id}`}>
                              <NavLink to={`/demandas/${c.id}`}>{c.nome}</NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  )}
                </SidebarMenuItem>
              </Collapsible>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>Administração</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={isActive(item.url)}>
                      <NavLink to={item.url} end>
                        <item.icon className="h-4 w-4" />
                        {!collapsed && <span>{item.title}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="p-4 border-t border-border">
        {!collapsed && profile && (
          <p className="text-xs text-muted-foreground mb-2 truncate">{profile.nome}</p>
        )}
        <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start text-muted-foreground hover:text-primary">
          <LogOut className="h-4 w-4 mr-2" />
          {!collapsed && 'Sair'}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
