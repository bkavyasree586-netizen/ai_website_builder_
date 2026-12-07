import React, { useEffect, useState } from 'react';
import { useNavigate,Link } from 'react-router-dom';
import { Loader2Icon, TrashIcon } from 'lucide-react';
// import { toast } from 'sonner';
// import API from '../config/axios';
// import Footer from '../components/Footer';
import type { Project } from '../types/index.ts';
import Footer from '../components/Footer.tsx';
import {dummyProjects} from '../assets/types.ts'

export default function Community() {
    const [Loading, setLoading] = useState(true);
    const [projects, setProjects] = useState<Project[]>([]);

    

    const navigate = useNavigate();

    const fetchProjects = async () => {
        setProjects(dummyProjects)
        setTimeout(() => {
            setLoading(false);
        }, 200);
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    return (
        <div className="relative min-h-screen overflow-hidden bg-[#080b12] text-white
            bg-[radial-gradient(ellipse_at_50%_0%,rgba(37,99,235,0.14),transparent_65%)]">

            <div className="relative z-10 mx-auto min-h-[75vh] max-w-7xl px-5 py-12 sm:px-8 md:py-16 lg:px-12">

                {Loading ? (
                    <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
                        <Loader2Icon className="h-9 w-9 animate-spin text-blue-400" />
                        <p className="text-sm text-gray-400">Loading your projects...</p>
                    </div>
                ) : (
                    projects.length > 0 ? (
                        <div>

                            {/* Header */}
                            <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

                                <div>
                                    <p className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-blue-400">
                                        Workspace
                                    </p>

                                    <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                                       Published Projects
                                    </h1>

                                    <p className="mt-2 text-sm text-gray-400">
                                        Manage and explore all your AI-generated websites.
                                    </p>
                                </div>

                                
                            </div>

                            {/* Projects Grid */}
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">

                                {projects.map((project) => (
                                    <Link to={`/view/${project.id}`}
                                        target='_blank'
                                        key={project.id}
                                        className="cursor-pointer overflow-hidden rounded-2xl border border-white/[0.09] bg-[#101722]/80 transition-all duration-300 hover:-translate-y-1 hover:border-blue-400/30 hover:shadow-[0_15px_45px_rgba(0,0,0,0.3)]"
                                    >

                                        {/* Website Preview */}
                                        <div className="relative h-[190px] overflow-hidden border-b border-white/[0.07] bg-[#151c28]">

                                            {project.current_code ? (
                                                <iframe
                                                    srcDoc={project.current_code}
                                                    sandbox="allow-scripts allow-same-origin"
                                                    title={`${project.name} preview`}
                                                    className="pointer-events-none h-full w-full border-0 bg-white"
                                                    style={{
                                                        transform: 'scale(0.25)',
                                                        transformOrigin: 'top left',
                                                        width: '400%',
                                                        height: '400%'
                                                    }}
                                                />
                                            ) : (
                                                <div className="flex h-full flex-col items-center justify-center gap-3 text-gray-500">
                                                    <span className="text-2xl">◇</span>
                                                    <p className="text-xs">No Preview Available</p>
                                                </div>
                                            )}

                                            <span className="absolute right-3 top-3 rounded-md border border-white/10 bg-black/60 px-2.5 py-1 text-[10px] text-gray-200 backdrop-blur-md">
                                                Website
                                            </span>
                                        </div>

                                        {/* Content */}
                                        <div className="p-5">

                                            <div className="flex items-center justify-between gap-3">

                                                <h2 className="truncate text-base font-semibold text-gray-100 transition-colors group-hover:text-blue-300">
                                                    {project.name}
                                                </h2>

                                            </div>

                                            <p className="mt-2 line-clamp-2 min-h-[40px] text-xs leading-5 text-gray-400">
                                                {project.initial_prompt}
                                            </p>

                                            {/* Actions */}
                                            <div
                                               
                                                className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4"
                                            >
                                                <span className="text-[11px] text-gray-500">
                                                    {new Date(project.createdAt).toLocaleDateString()}
                                                </span>

                                                <div className="flex items-center gap-2">
                                                    <button
                                                        className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-gray-300 transition hover:border-blue-400/30 hover:bg-blue-500/10 hover:text-blue-300"
                                                    >                     
                                                        <span className="rounded-full py-[0.5px] px-1 mx-2  border border-white">
                                                            {project.user?.name?.slice(0,1)}
                                                        </span>
                                                        {project.user?.name}
                                                    </button>

                                                 
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    ) : (

                        /* Empty State */
                        <div className="flex min-h-[430px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-5 text-center">

                            <h2 className="text-xl font-semibold tracking-tight text-white">
                                You have No Projects Yet
                            </h2>

                            <p className="mt-3 max-w-sm text-sm leading-6 text-gray-400">
                                Start creating your first website with AI. Your projects will appear here.
                            </p>

                            <button
                                onClick={() => navigate('/')}
                                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-medium text-white shadow-lg shadow-blue-500/20 transition hover:-translate-y-0.5 hover:bg-blue-400 active:scale-95"
                            >
                                + Create New
                            </button>
                        </div>
                    )
                )}
            </div>

            <div className="relative z-10 border-t border-white/[0.06]">
                <Footer />
            </div>
        </div>
    );
}
