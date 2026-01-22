"use client";

import { useState, useEffect } from "react";
import { Heart } from "lucide-react";

interface LikeButtonProps {
    item: any;
    deviceId: string;
    handleLike: (e: React.MouseEvent, item: any) => void;
    isOverlay?: boolean;
    isDarkMode: boolean;
}

export default function LikeButton({ item, deviceId, handleLike, isOverlay = false, isDarkMode }: LikeButtonProps) {
    const serverLiked = item.likes?.includes(deviceId);
    const serverCount = item.likeCount || 0;

    const [liked, setLiked] = useState(serverLiked);
    const [count, setCount] = useState(serverCount);

    useEffect(() => {
        setLiked(serverLiked);
        setCount(serverCount);
    }, [serverLiked, serverCount]);

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        const newLiked = !liked;
        setLiked(newLiked);
        setCount((prev: number) => newLiked ? prev + 1 : prev - 1);
        handleLike(e, item);
    };

    return (
        <button 
            onClick={handleClick} 
            className={`flex items-center gap-1.5 transition-all duration-200 active:scale-90 z-20 group
            ${isOverlay 
                ? "bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full text-white hover:bg-black/60 border border-white/10" 
                : `${isDarkMode ? 'bg-white/10 border-white/10 text-white hover:bg-white/20' : 'bg-white border-gray-100 text-gray-700 hover:bg-gray-50'} px-3 py-1.5 rounded-full border shadow-sm`
            }`}
        >
            <Heart 
                size={isOverlay ? 16 : 18} 
                className={`transition-all duration-300 ${liked ? "fill-red-500 text-red-500 scale-110" : "text-current group-hover:scale-110"}`} 
            />
            <span className={`font-bold ${isOverlay ? "text-xs" : "text-sm"}`}>
                {count}
            </span>
        </button>
    );
}