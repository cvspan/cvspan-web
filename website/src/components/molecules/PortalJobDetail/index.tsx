'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import Button from '@/components/molecules/Button';
import PortalHtml from '@/components/molecules/PortalContent/PortalHtml';
import { ANIMATE_PROPS } from '@/helpers/motion';
import { recordJobView, type PortalJobDetail } from '@/lib/portal';
import ApplyForm from './ApplyForm';

/** Where the "Apply here" button goes: the form below, an email, or an external page. */
function applyHref(job: PortalJobDetail) {
    if (job.apply.method === 'email' && job.apply.target) return `mailto:${job.apply.target}`;
    if (job.apply.method === 'url' && job.apply.target) return job.apply.target;
    return '#apply';
}

/** "21 October 2026". Fixed to UTC so the server and the browser always print the same day. */
function formatDate(isoDate: string) {
    return new Date(isoDate).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    });
}

/** Whole days until the closing date, counting the closing day itself. Negative once it has passed. */
function daysUntil(isoDate: string) {
    const lastMoment = new Date(`${isoDate.slice(0, 10)}T23:59:59Z`).getTime();
    return Math.ceil((lastMoment - Date.now()) / 86_400_000);
}

function openingsLabel(count: number) {
    return count === 1 ? '1 opening' : `${count} openings`;
}

type IconName = 'briefcase' | 'level' | 'people' | 'pin' | 'clock' | 'language' | 'wallet' | 'calendar';

/** Simple outline icons, drawn inline so the page loads nothing extra. */
const ICON_PATHS: Record<IconName, React.ReactNode> = {
    briefcase: (
        <>
            <rect x="3" y="7" width="18" height="13" rx="2" />
            <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            <path d="M3 13h18" />
        </>
    ),
    level: (
        <>
            <path d="M5 20v-5" />
            <path d="M12 20V9" />
            <path d="M19 20V4" />
        </>
    ),
    people: (
        <>
            <circle cx="9" cy="8" r="3.5" />
            <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
            <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8" />
            <path d="M18 14.4c2 .7 3.5 2.5 3.5 5.6" />
        </>
    ),
    pin: (
        <>
            <path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z" />
            <circle cx="12" cy="9.5" r="2.5" />
        </>
    ),
    clock: (
        <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
        </>
    ),
    language: (
        <>
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18" />
            <path d="M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3Z" />
        </>
    ),
    wallet: (
        <>
            <path d="M4 7a2 2 0 0 1 2-2h12v3" />
            <rect x="3" y="7" width="18" height="13" rx="2" />
            <path d="M16 13.5h2" />
        </>
    ),
    calendar: (
        <>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 10h18" />
            <path d="M8 3v4" />
            <path d="M16 3v4" />
        </>
    ),
};

const Icon = ({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
    >
        {ICON_PATHS[name]}
    </svg>
);

/** The rounded blue square that holds an icon. */
const IconTile = ({ name, large = false }: { name: IconName; large?: boolean }) => (
    <span
        className={`flex shrink-0 items-center justify-center rounded-[12px] bg-[#1a1aff]/[0.08] text-[#1a1aff] ${
            large ? 'h-12 w-12' : 'h-10 w-10'
        }`}
    >
        <Icon name={name} />
    </span>
);

/** One icon, label and value in the "Role at a glance" panel. */
const Fact = ({ icon, label, value, note }: { icon: IconName; label: string; value: string; note?: string | null }) => (
    <div className="flex min-w-0 items-start gap-3">
        <IconTile name={icon} />
        <div className="min-w-0">
            <dt className="mb-[2px] font-eudoxus text-[13px] leading-[18px] text-[#767676]">{label}</dt>
            <dd className="font-eudoxus text-[16px] font-medium leading-[22px] text-[#1a1a1a]">{value}</dd>
            {note && <dd className="mt-[2px] font-eudoxus text-[14px] leading-[20px] text-[#767676]">{note}</dd>}
        </div>
    </div>
);

/** "12 days left", or "Closes today". Nothing once the date has gone. */
const DaysLeft = ({ closingDate }: { closingDate: string }) => {
    const days = daysUntil(closingDate);
    if (days < 0) return null;
    const urgent = days <= 7;
    return (
        <span
            suppressHydrationWarning
            className={`inline-block rounded-[20px] px-3 py-1 font-eudoxus text-[13px] font-medium ${
                urgent ? 'bg-[#FEF0C7] text-[#93370D]' : 'bg-[#1a1aff]/10 text-[#1a1aff]'
            }`}
        >
            {days === 0 ? 'Closes today' : days === 1 ? '1 day left' : `${days} days left`}
        </span>
    );
};

/** Everything a person weighs before applying, in one place instead of a row of small pills. */
const RoleAtAGlance = ({ job }: { job: PortalJobDetail }) => {
    const closed = job.closingDate ? daysUntil(job.closingDate) < 0 : false;
    const where = job.location ?? job.workModeLabel;
    const mode = job.location && job.workModeLabel ? job.workModeLabel : null;

    return (
        <section
            aria-label="Role at a glance"
            className="mb-10 overflow-hidden rounded-[20px] border-[1px] border-[#E6E6E6] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
        >
            {job.salary && (
                <div className="flex items-center gap-4 border-b-[1px] border-[#E6E6E6] bg-[#1a1aff]/[0.04] p-5 lg:px-8 lg:py-6">
                    <IconTile name="wallet" large />
                    <div className="min-w-0">
                        <p className="mb-[2px] font-eudoxus text-[13px] leading-[18px] text-[#767676]">Pay</p>
                        <p className="font-eudoxus text-[20px] font-semibold leading-[28px] text-[#1a1aff] lg:text-[26px] lg:leading-[34px]">
                            {job.salary.display}
                        </p>
                    </div>
                </div>
            )}

            <dl className="grid grid-cols-1 gap-x-8 gap-y-6 p-5 sm:grid-cols-2 lg:grid-cols-3 lg:p-8">
                <Fact icon="briefcase" label="Employment" value={job.employmentLabel} />
                <Fact icon="level" label="Level" value={job.seniorityLabel} />
                <Fact icon="people" label="Openings" value={openingsLabel(job.openings)} />
                <Fact icon="pin" label="Where" value={where} note={mode} />
                {job.experience && <Fact icon="clock" label="Experience" value={job.experience} />}
                {job.language && <Fact icon="language" label="Language" value={job.language} />}
            </dl>

            {job.closingDate && (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-[1px] border-[#E6E6E6] bg-[#FAFAFA] px-5 py-4 lg:px-8">
                    <div className="flex items-center gap-3 font-eudoxus text-[15px] text-[#484848]">
                        <span className="text-[#1a1aff]">
                            <Icon name="calendar" />
                        </span>
                        <span>
                            Applications {closed ? 'closed' : 'close'} on{' '}
                            <span className="font-medium text-[#1a1a1a]">{formatDate(job.closingDate)}</span>
                        </span>
                    </div>
                    {!closed && <DaysLeft closingDate={job.closingDate} />}
                </div>
            )}
        </section>
    );
};

const ApplyButton = ({ job }: { job: PortalJobDetail }) => (
    <Link href={applyHref(job)}>
        <Button
            fullWidth
            height="56px"
            title="APPLY HERE"
            rightIcon={'/assets/images/arrowUp.svg'}
            animateRightIconOnHover
            rightIconSize="24px"
        />
    </Link>
);

/** A role published from the CVSpan Portal. Mirrors the layout of the original hand-written role pages. */
const PortalJobDetailView = ({ job }: { job: PortalJobDetail }) => {
    // One view per visit, shown to the team beside the number of applications.
    React.useEffect(() => recordJobView(job.slug), [job.slug]);

    return (
        <section className="py-[80px] lg:py-[120px]">
            <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-[32px] px-[16px] lg:flex-row">
                <motion.div
                    {...ANIMATE_PROPS({ delay: 0, from: 'left' })}
                    className="hidden h-auto w-full max-w-full flex-col lg:sticky lg:top-[100px] lg:flex lg:h-[264px] lg:max-w-[200px]"
                >
                    <ApplyButton job={job} />
                    <p className="mt-3 text-center font-eudoxus text-[13px] leading-[20px] text-[#767676]">
                        {openingsLabel(job.openings)}
                        {job.closingDate && daysUntil(job.closingDate) >= 0 && (
                            <>
                                <br />
                                Closes {formatDate(job.closingDate)}
                            </>
                        )}
                    </p>
                </motion.div>

                <div className="ml-auto w-full pt-[60px] lg:max-w-[800px] lg:pt-0">
                    <div className="mb-[32px]">
                        <h1 className="mb-3 font-pp-mori text-[34px] font-semibold leading-[42px] text-[#1a1a1a] lg:text-[60px] lg:leading-[64px]">
                            {job.title}
                        </h1>
                        {job.department && (
                            <span className="font-eudoxus text-[24px] font-medium leading-[32px] text-[#1a1aff]">
                                {job.department.name}
                            </span>
                        )}
                    </div>

                    {job.summary && (
                        <p className="mb-8 font-eudoxus text-[18px] leading-[28px] text-[#1a1a1a]">{job.summary}</p>
                    )}

                    <RoleAtAGlance job={job} />

                    <PortalHtml html={job.descriptionHtml} />

                    {job.skills.length > 0 && (
                        <div className="mt-10">
                            <p className="mb-4 font-eudoxus text-[24px] font-medium leading-[32px] text-[#1a1a1a]">
                                Skills
                            </p>
                            <ul className="flex flex-wrap gap-[8px]">
                                {job.skills.map((skill) => (
                                    <li
                                        key={skill}
                                        className="rounded-[20px] border-[1px] border-[#D1D1D1] px-3 py-1 font-eudoxus text-[14px] text-[#484848]"
                                    >
                                        {skill}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {job.apply.method === 'portal' && (
                        <div className="mt-12 border-t-[1px] border-[#D1D1D1] pt-10">
                            <ApplyForm slug={job.slug} title={job.title} />
                        </div>
                    )}
                </div>
            </div>

            <div className="sticky bottom-0 left-0 right-0 z-50 mt-[60px] w-full border-t-[1px] border-[#D1D1D1] bg-white p-4 lg:hidden">
                <ApplyButton job={job} />
            </div>
        </section>
    );
};

export default PortalJobDetailView;
