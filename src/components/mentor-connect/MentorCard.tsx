import { ArrowRight, Check, Star, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/lib/language-context";
import { getText } from "@/lib/getText";
import { Mentor } from "@/lib/types";
import { useAuth } from "@/lib/auth-context";

interface MentorCardProps {
  mentor: Mentor;
}

export function MentorCard({ mentor }: MentorCardProps) {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { user } = useAuth();

  if (!mentor) return null;

  const mentorId = mentor.id || (mentor as { _id?: string })._id;
  const name = getText(mentor.name);
  const role = getText(mentor.role);
  const company = mentor.company || "Nashik Industry";
  const industry = mentor.industry || "Software";
  const avatar =
    mentor.avatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "Mentor")}&background=0D5C54&color=ffffff`;
  const isFollowing = !!mentorId && Array.isArray(user?.following) && user.following.includes(mentorId);
  const skills = Array.isArray(mentor.skills) ? mentor.skills.slice(0, 3) : [];

  return (
    <div
      onClick={() => mentorId && navigate(`/mentor/profile/${mentorId}`)}
      className="surface-card p-5 flex flex-col justify-between gap-4 hover:border-primary/40 transition-colors cursor-pointer group"
    >
      <div className="space-y-3">
        <div className="flex items-start gap-3.5">
          <img
            src={avatar}
            alt={name}
            className="w-12 h-12 rounded-full object-cover border border-border shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-semibold text-sm text-foreground truncate group-hover:text-primary transition-colors">
                {name}
              </h4>
              {mentor.averageRating > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground shrink-0">
                  <Star size={12} className="fill-amber-500 text-amber-500" />
                  {mentor.averageRating.toFixed(1)}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{role}</p>
            <p className="text-xs font-medium text-foreground/80 line-clamp-1">{company}</p>
          </div>
        </div>

        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {skills.map((skill) => (
              <span
                key={skill}
                className="px-2 py-0.5 rounded bg-secondary text-secondary-foreground text-[11px] font-medium"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-border flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2.5 text-muted-foreground">
          <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-medium">
            {industry}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users size={12} /> {mentor.followers || 0}
          </span>
          {isFollowing && (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <Check size={12} /> Following
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 font-medium text-primary group-hover:translate-x-0.5 transition-transform">
          {t("mentor.viewProfile") || "Profile"} <ArrowRight size={13} />
        </span>
      </div>
    </div>
  );
}
