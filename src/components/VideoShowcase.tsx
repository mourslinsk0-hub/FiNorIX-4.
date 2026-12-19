import React from 'react';
import { Film, PlayCircle } from 'lucide-react';
import { VideoSlot, VideosConfigDoc } from '../types/hub';
import { toYoutubeEmbedUrl } from '../data/platforms';

interface VideoShowcaseProps {
  videos: VideosConfigDoc;
  compact?: boolean;
}

const VideoCard: React.FC<{ video: VideoSlot }> = ({ video }) => {
  const youtubeEmbed = video.url ? toYoutubeEmbedUrl(video.url) : null;
  const hasVideo = Boolean(video.url && video.kind !== 'empty');

  return (
    <div className="rounded-[24px] bg-white border border-[#F2E0D2] overflow-hidden flex flex-col">
      <div className="relative aspect-video bg-[#0F172A] flex items-center justify-center overflow-hidden">
        {hasVideo ? (
          youtubeEmbed ? (
            <iframe
              src={youtubeEmbed}
              title={video.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video
              src={video.url}
              controls
              playsInline
              preload="metadata"
              className="w-full h-full object-contain bg-black"
            />
          )
        ) : (
          <div className="flex flex-col items-center justify-center text-center px-6 py-8 bg-gradient-to-br from-[#1E293B] to-[#0F172A] w-full h-full">
            <PlayCircle className="h-11 w-11 text-[#FF6B1A]/85 mb-2.5" />
            <p className="text-sm font-semibold text-white">ভিডিও {video.slot} এখনো যুক্ত হয়নি</p>
            <p className="text-xs text-[#94A3B8] mt-1">শীঘ্রই গাইড ভিডিও এখানে দেখা যাবে</p>
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-2">
        <div>
          <div className="text-xs font-medium text-[#FF6B1A]">
            ভিডিও স্লট {video.slot}
            {video.updatedAtLabel && video.kind !== 'empty' ? ` · ${video.updatedAtLabel}` : ''}
          </div>
          <h3 className="font-display text-base font-bold text-[#0F172A] mt-0.5 leading-snug">
            {video.title}
          </h3>
          {video.description && (
            <p className="text-[13px] text-[#64748B] mt-1 leading-relaxed">
              {video.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export const VideoShowcase: React.FC<VideoShowcaseProps> = ({
  videos,
  compact = false,
}) => {
  return (
    <section className={compact ? '' : 'mt-6'}>
      <div className="flex items-center gap-2 mb-3.5">
        <Film className="h-5 w-5 text-[#FF6B1A] shrink-0" />
        <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] truncate">
          গাইড ও টিউটোরিয়াল ভিডিও
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <VideoCard video={videos.slot1} />
        <VideoCard video={videos.slot2} />
      </div>
    </section>
  );
};
