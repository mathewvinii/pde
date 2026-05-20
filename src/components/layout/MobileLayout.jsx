import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Home, ClipboardList, User, FilePenLine, Route, LayoutDashboard, BarChart3, TrendingUp } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { cn } from "@/lib/utils";
import { usePagePrefetch } from '../hooks/usePagePrefetch';
import { motion } from 'framer-motion';

export default function MobileLayout({ children, user, hasPermission, handleLogout, currentPageName }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [isEvaluateSheetOpen, setIsEvaluateSheetOpen] = useState(false);
    const [isDashboardSheetOpen, setIsDashboardSheetOpen] = useState(false);
    const { prefetchPage } = usePagePrefetch();

    const handleNavigation = (path) => {
        navigate(path);
    };

    const NavLink = ({ to, icon: Icon, label, disabled = false, requiresPermission = false, permissionName = null, action = 'visualizar', onClick, pageName = null, customIsActive }) => {
        const commonWrapperClasses = "flex-1 text-center";
        const contentClasses = "flex flex-col items-center justify-center w-full h-full p-2 relative";
        const activeClasses = "text-purple-600";
        const inactiveClasses = "text-slate-500";
        const disabledClasses = "opacity-50 cursor-not-allowed";

        const isLinkActive = customIsActive ? customIsActive(to) : (to ? location.pathname === to : false);
        const isActuallyDisabled = disabled || (requiresPermission && !hasPermission(permissionName, action, user));

        const handleClick = (e) => {
            if (isActuallyDisabled) {
                e.preventDefault();
                return;
            }
            if (onClick) {
                onClick(e);
            } else if (to) {
                handleNavigation(to);
            }
        };

        const handlePrefetch = () => {
            if (pageName && !isActuallyDisabled) {
                prefetchPage(pageName);
            }
        };

        const linkContent = (
            <div className={`${contentClasses} ${isLinkActive ? activeClasses : inactiveClasses}`}>
                <div className="relative p-1">
                    <Icon className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" />
                    {isLinkActive &&
                        <motion.div
                            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-yellow-400 rounded-full shadow-[0_0_8px_theme(colors.yellow.400)]"
                            layoutId="mobile-nav-indicator"
                        />
                    }
                </div>
                <span className="text-xxs leading-tight tracking-wide mt-0.5">{label}</span>
            </div>
        );

        const Element = to ? Link : 'button';
        const props = to ? { to } : { type: 'button' };

        return (
            <Element
                {...props}
                onClick={handleClick}
                onTouchStart={handlePrefetch}
                onMouseEnter={handlePrefetch}
                disabled={isActuallyDisabled}
                className={`${commonWrapperClasses} ${isActuallyDisabled ? disabledClasses : ''}`}
                aria-disabled={isActuallyDisabled}
            >
                {linkContent}
            </Element>
        );
    };

    const navItemsConfig = [
        {
            label: 'Início',
            icon: Home,
            to: createPageUrl('Dashboard'),
            pageName: 'Dashboard',
            customIsActive: (path) => location.pathname === path || currentPageName === 'Dashboard'
        },
        {
            label: 'Dashboard',
            icon: LayoutDashboard,
            onClick: () => setIsDashboardSheetOpen(true),
            requiresPermission: true,
            permissionName: 'Dashboard',
            customIsActive: (path) => location.pathname === createPageUrl('Dashboard') || location.pathname === createPageUrl('DashboardRotasDiversas')
        },
        {
            label: 'Avaliar',
            icon: ClipboardList,
            onClick: () => setIsEvaluateSheetOpen(true),
            requiresPermission: true,
            permissionName: 'NovaAvaliacaoTrade',
            pageName: 'NovaAvaliacaoTrade',
        },
        {
            label: 'Perfil',
            icon: User,
            to: createPageUrl('Perfil'),
            requiresPermission: true,
            permissionName: 'Perfil',
            pageName: 'Perfil'
        }
    ];

    return (
        <div className="bg-slate-50 min-h-screen font-sans">
            <main className="pb-20">
                {children}
            </main>

            <Dialog open={isEvaluateSheetOpen} onOpenChange={setIsEvaluateSheetOpen}>
                <DialogContent className="max-w-sm mx-auto">
                    <DialogHeader>
                        <DialogTitle>Qual avaliação você deseja realizar?</DialogTitle>
                    </DialogHeader>
                    <div className="grid grid-cols-1 gap-4 pt-4">
                        {hasPermission('NovaAvaliacaoTrade', 'visualizar', user) && (
                            <Link to={createPageUrl('NovaAvaliacaoTrade')} onClick={() => setIsEvaluateSheetOpen(false)}>
                                <Card className="p-4 flex flex-col items-center justify-center text-center hover:bg-gray-100">
                                    <FilePenLine className="w-10 h-10 text-purple-600 mb-2" />
                                    <p className="font-semibold text-slate-700">Circuito de Execução</p>
                                    <p className="text-xs text-slate-500">Avaliações de Vendedores</p>
                                </Card>
                            </Link>
                        )}
                        {hasPermission('RotasDiversas', 'visualizar', user) && (
                            <Link to={createPageUrl('RotasDiversas')} onClick={() => setIsEvaluateSheetOpen(false)}>
                                <Card className="p-4 flex flex-col items-center justify-center text-center hover:bg-gray-100">
                                    <Route className="w-10 h-10 text-indigo-600 mb-2" />
                                    <p className="font-semibold text-slate-700">Rotas Assessment</p>
                                    <p className="text-xs text-slate-500">Formulários de Rotas Diversas</p>
                                </Card>
                            </Link>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={isDashboardSheetOpen} onOpenChange={setIsDashboardSheetOpen}>
                <DialogContent className="max-w-sm mx-auto">
                    <DialogHeader>
                        <DialogTitle>Qual resultado você quer ver?</DialogTitle>
                    </DialogHeader>
                    <div className="grid grid-cols-1 gap-4 pt-4">
                        {hasPermission('DashboardRotasDiversas', 'visualizar', user) && (
                            <Link to={createPageUrl('DashboardRotasDiversas')} onClick={() => setIsDashboardSheetOpen(false)}>
                                <Card className="p-4 flex flex-col items-center justify-center text-center hover:bg-gray-100">
                                    <BarChart3 className="w-10 h-10 text-green-600 mb-2" />
                                    <p className="font-semibold text-slate-700">Resultados Assessment</p>
                                    <p className="text-xs text-slate-500">Acompanhe os dashboards de Rotas</p>
                                </Card>
                            </Link>
                        )}
                        {hasPermission('Dashboard', 'visualizar', user) && (
                            <Link to={createPageUrl('Dashboard')} onClick={() => setIsDashboardSheetOpen(false)}>
                                <Card className="p-4 flex flex-col items-center justify-center text-center hover:bg-gray-100">
                                    <TrendingUp className="w-10 h-10 text-blue-600 mb-2" />
                                    <p className="font-semibold text-slate-700">Resultados Circuito de Execução</p>
                                    <p className="text-xs text-slate-500">Acompanhe os dashboards de Trade</p>
                                </Card>
                            </Link>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-top">
                <nav className="flex justify-around items-center h-16">
                    {navItemsConfig.map((item) => (
                        <NavLink key={item.label} {...item} />
                    ))}
                </nav>
            </footer>
        </div>
    );
}