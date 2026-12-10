export default function Footer() {
    return (
        <footer className="border-t border-white/10 bg-[#080b12] px-6 py-10">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 sm:flex-row">

                <div className="text-center sm:text-left">
                    <h2 className="text-lg font-semibold text-white">
                        AI Website Builder
                    </h2>
                    <p className="mt-2 text-sm text-gray-400">
                        Build, create, and launch websites with AI.
                    </p>
                </div>

                <p className="text-sm text-gray-500">
                    © {new Date().getFullYear()} AI Website. All rights reserved.
                </p>
            </div>
        </footer>
    );
}