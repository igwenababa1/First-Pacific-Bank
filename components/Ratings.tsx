import React, { useMemo } from 'react';
import { CUSTOMER_REVIEWS, TOP_RATED_STAFF } from './constants';
import { StarIcon } from './Icons';

const StarRating: React.FC<{ rating: number; className?: string }> = ({ rating, className = 'w-5 h-5' }) => (
    <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
            <div key={i}>
                <StarIcon
                    className={`${className} ${i < Math.floor(rating) ? 'text-amber-400' : 'text-slate-300 dark:text-slate-700'}`}
                />
            </div>
        ))}
    </div>
);

export const Ratings: React.FC = () => {
    const overallSatisfaction = useMemo(() => {
        const totalRating = CUSTOMER_REVIEWS.reduce((sum, review) => sum + review.rating, 0);
        return (totalRating / CUSTOMER_REVIEWS.length).toFixed(1);
    }, []);

    return (
        <div className="space-y-10">
            <div className="text-center">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white font-serif">Client Satisfaction</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-2xl mx-auto">Verified feedback from First Pacific Bank clients across private and commercial banking services.</p>
            </div>

            {/* Overall Score */}
            <div className="bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm p-8 flex flex-col items-center justify-center text-center">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Overall Satisfaction Score</p>
                <p className="text-6xl font-bold text-slate-900 dark:text-white my-2 tabular-nums font-serif">{overallSatisfaction}</p>
                <div className="flex justify-center">
                    <StarRating rating={Number(overallSatisfaction)} className="w-7 h-7" />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5">Based on {CUSTOMER_REVIEWS.length} verified client reviews</p>
            </div>

            {/* Customer Reviews */}
            <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-5 font-serif">Client Testimonials</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {CUSTOMER_REVIEWS.map(review => (
                        <div key={review.id} className="bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6">
                            <div className="flex items-center space-x-3.5 mb-4">
                                <div className="w-11 h-11 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded-full flex items-center justify-center font-bold text-base">
                                    {review.author.charAt(0)}
                                </div>
                                <div>
                                    <p className="font-bold text-slate-900 dark:text-white text-sm">{review.author}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{review.location}</p>
                                </div>
                            </div>
                            <StarRating rating={review.rating} />
                            <p className="text-xs text-slate-700 dark:text-slate-300 mt-3 leading-relaxed">"{review.comment}"</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Top Rated Staff */}
            <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-5 font-serif">Private Banking Advisors</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {TOP_RATED_STAFF.map(staff => (
                        <div key={staff.id} className="bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6 text-center">
                            <div className="relative inline-block mb-4">
                                <img src={staff.imageUrl} alt={staff.name} className="w-24 h-24 rounded-full object-cover shadow-md border border-slate-200 dark:border-slate-700" />
                                <div className="absolute bottom-0 right-0 bg-white dark:bg-slate-800 rounded-full p-1 shadow-md border border-slate-200 dark:border-slate-700">
                                    <StarIcon className="w-4 h-4 text-amber-400" />
                                </div>
                            </div>
                            <h4 className="font-bold text-base text-slate-900 dark:text-white">{staff.name}</h4>
                            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">{staff.title}</p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2">{staff.bio}</p>
                            <div className="mt-4 flex justify-center items-center space-x-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full py-1 px-3 w-fit mx-auto">
                                <span className="font-bold text-xs text-slate-900 dark:text-white tabular-nums">{staff.rating}</span>
                                <StarIcon className="w-3.5 h-3.5 text-amber-400" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
