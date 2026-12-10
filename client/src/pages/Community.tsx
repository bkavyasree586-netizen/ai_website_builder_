import { useCallback, useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AlertCircle, Loader2Icon, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import type { Project } from '../types/index.ts';
import Footer from '../components/Footer.tsx';
import { getPublishedProjects } from '../lib/api';
import { getApiErrorMessage } from '../lib/axios';

export default function Community() {
    const [loading, setLoading] = useState(true);
    const [projects, setProjects] = useState<Project[]>([]);
    const [error, setError] = useState<string | null>(null);

    const navigate = useNavigate();

    const fetchProjects = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getPublishedProjects();
            setProjects(data);
        } catch (err) {
            const msg = getApiErrorMessage(err, 'Failed to fetch community projects');
            setError(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchProjects();
    }, [fetchProjects]);

    return (
        <div className="relative min-h-screen overflow-hidden bg-[#080b12] text-white
            bg-[radial-gradient(ellipse_at_50%_0%,rgba(37,99,235,0.14),transparent_65%)]">

            <div className="relative z-10 mx-auto min-h-[75vh] max-w-7xl px-5 py-12 sm:px-8 md:py-16 lg:px-12">

                {loading ? (
                    <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
                        <Loader2Icon className="h-9 w-9 animate-spin text-blue-400" />
                        <p className="text-sm text-gray-400">Loading published projects...</p>
                    </div>
                ) : error ? (
                    <div className="flex min-h-[400px] flex-col items-center justify-center text-center">
                        <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-6">
                            <AlertCircle className="h-8 w-8 text-red-400" />
                            <h2 className="text-lg font-semibold text-white">Failed to load community</h2>
                            <p className="text-sm text-red-200">{error}</p>
                            <button
                                onClick={() => void fetchProjects()}
                                className="mt-2 inline-flex items-center gap-2 rounded-xl bg-blue-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-400 cursor-pointer"
                            >
                                <RefreshCw size={15} />
                                Retry
                            </button>
                        </div>
                    </div>
                ) : projects.length > 0 ? (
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
                                    Explore websites created and published by the community.
                                </p>
                            </div>
                        </div>

                        {/* Projects Grid */}
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {projects.map((project) => {
                                const authorName = project.user?.name || 'Community Creator';

                                return (
                                    <Link
                                        to={`/view/${project.id}`}
                                        target="_blank"
                                        key={project.id}
                                        className="group cursor-pointer overflow-hidden rounded-2xl border border-white/[0.09] bg-[#101722]/80 transition-all duration-300 hover:-translate-y-1 hover:border-blue-400/30 hover:shadow-[0_15px_45px_rgba(0,0,0,0.3)]"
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
                                                        height: '400%',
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
                                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                                                <span className="text-[11px] text-gray-500">
                                                    {new Date(project.createdAt).toLocaleDateString()}
                                                </span>

                                                <div className="flex items-center gap-2">
                                                    <span className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-gray-300">
                                                        <span className="mx-1 rounded-full border border-white px-1.5 py-[0.5px]">
                                                            {authorName.slice(0, 1).toUpperCase()}
                                                        </span>
                                                        {authorName}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    /* Empty State */
                    <div className="flex min-h-[430px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-5 text-center">
                        <h2 className="text-xl font-semibold tracking-tight text-white">
                            No Published Projects Yet
                        </h2>

                        <p className="mt-3 max-w-sm text-sm leading-6 text-gray-400">
                            Be the first to create and publish a website with AI.
                        </p>

                        <button
                            onClick={() => navigate('/')}
                            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-medium text-white shadow-lg shadow-blue-500/20 transition hover:-translate-y-0.5 hover:bg-blue-400 active:scale-95 cursor-pointer"
                        >
                            + Create New
                        </button>
                    </div>
                )}
            </div>

            <div className="relative z-10 border-t border-white/[0.06]">
                <Footer />
            </div>
        </div>
    );
}
