'use client';
import React, { useId, useState } from 'react';
import { motion } from 'framer-motion';
import { ANIMATE_PROPS } from '@/helpers/motion';
import { trackEvent } from '@/lib/analytics';
import { subscribeToNewsletter } from '@/lib/portal';

type Status = 'idle' | 'sending' | 'sent';

/** "Don't miss anything": the newsletter sign-up. The person confirms their address from an email we send. */
const CTA_MissAnything = ({ source = 'website' }: { source?: string }) => {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState<Status>('idle');
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const messageId = useId();

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (status === 'sending') return;

        const trap = String(new FormData(event.currentTarget).get('website') ?? '');
        setStatus('sending');
        setError(null);

        const result = await subscribeToNewsletter(email.trim(), source, trap);
        if (!result.ok) {
            setError(result.message);
            setStatus('idle');
            return;
        }

        // A confirmed-by-email sign-up is the site's quietest conversion, still worth counting.
        trackEvent('generate_lead', { lead_type: 'newsletter', source });
        setMessage(result.message);
        setStatus('sent');
    }

    return (
        <div className="bg-cta-bg m-auto h-auto min-h-[300px] w-full overflow-x-clip bg-cover bg-center bg-no-repeat bg-origin-border py-[60px] pb-12 pl-6 pr-6 pt-12 text-white lg:h-[630px] lg:py-[120px]">
            <div className="m-auto flex h-full w-full max-w-[1200px] flex-col justify-between gap-[40px] md:flex-row">
                <motion.div {...ANIMATE_PROPS({ from: 'left' })}>
                    <h2
                        className="font-euxodus max-w-[580px] font-medium text-white"
                        style={{ fontSize: 'clamp(3rem, 8.6875vw, 7.5rem)', lineHeight: 1 }}
                    >
                        Don’t miss anything
                    </h2>
                </motion.div>
                <motion.div
                    {...ANIMATE_PROPS({ from: 'right' })}
                    className="flex w-full max-w-[580px] flex-col gap-5 md:items-end md:justify-between lg:justify-between"
                >
                    {status === 'sent' ? (
                        <div
                            role="status"
                            className="mt-[100px] w-full self-end border-b-[1px] border-b-[#fefefe] pb-[24px] lg:mt-[0px]"
                        >
                            <p className="text-[24px] leading-[34px] text-white lg:text-[34px] lg:leading-[42px]">
                                Almost there
                            </p>
                            <p className="mt-3 text-[16px] leading-[24px] text-white/80">{message}</p>
                        </div>
                    ) : (
                        <motion.form
                            onSubmit={onSubmit}
                            whileHover="on_hover"
                            whileFocus="on_hover"
                            className="group mt-[100px] flex w-full flex-col self-end border-b-[1px] border-b-[#fefefe] pb-[24px] transition-colors focus-within:shadow-[0_1px_0_0_#ffffff] lg:mt-[0px] lg:self-end lg:justify-self-end"
                        >
                            <div className="flex w-full items-center justify-between gap-5">
                                <label htmlFor="newsletter-email" className="sr-only">
                                    Email address
                                </label>
                                <input
                                    id="newsletter-email"
                                    name="email"
                                    type="email"
                                    required
                                    maxLength={254}
                                    autoComplete="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="Subscribe to newsletter"
                                    aria-invalid={Boolean(error)}
                                    aria-describedby={error ? messageId : undefined}
                                    className="min-w-0 flex-1 bg-transparent text-[21px] leading-[42px] text-white outline-none placeholder:text-white/70 focus:placeholder:text-white/40 sm:text-[24px] lg:text-[34px] [&:-webkit-autofill]:caret-white [&:-webkit-autofill]:[-webkit-text-fill-color:#ffffff] [&:-webkit-autofill]:[transition:background-color_99999s_ease-in-out_0s]"
                                />

                                {/* Honeypot: people never see this, so anything typed in it is a bot. */}
                                <input
                                    name="website"
                                    type="text"
                                    tabIndex={-1}
                                    autoComplete="off"
                                    aria-hidden="true"
                                    className="absolute left-[-9999px] h-0 w-0 opacity-0"
                                />

                                <motion.button
                                    type="submit"
                                    disabled={status === 'sending'}
                                    aria-label={status === 'sending' ? 'Subscribing' : 'Subscribe to newsletter'}
                                    className="relative flex h-[40px] w-[40px] shrink-0 items-center justify-center overflow-hidden text-white outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-wait"
                                >
                                    {status === 'sending' ? (
                                        <span
                                            aria-hidden="true"
                                            className="h-[22px] w-[22px] animate-spin rounded-full border-2 border-white/30 border-t-white"
                                        />
                                    ) : (
                                        <>
                                            <motion.img
                                                initial={{ x: '-30px', y: 30, opacity: 0 }}
                                                variants={{ on_hover: { x: 0, y: 0, opacity: 1 } }}
                                                src="/assets/icons/arrow-up-big-white.svg"
                                                className="absolute inset-0 m-auto h-[40px] w-[40px]"
                                                alt=""
                                                decoding="async"
                                            />
                                            <motion.img
                                                initial={{ x: 0, y: 0, opacity: 1 }}
                                                variants={{ on_hover: { x: 30, y: -30, opacity: 0 } }}
                                                src="/assets/icons/arrow-up-big-white.svg"
                                                className="absolute inset-0 m-auto h-[24px] w-[24px] lg:h-[40px] lg:w-[40px]"
                                                alt=""
                                                decoding="async"
                                            />
                                        </>
                                    )}
                                </motion.button>
                            </div>

                            <p
                                id={messageId}
                                role="alert"
                                className="mt-3 min-h-[20px] text-[14px] leading-[20px] text-[#ffb4b4]"
                            >
                                {error}
                            </p>
                            {!error && (
                                <p className="text-[13px] leading-[20px] text-white/60">
                                    We email a link to confirm. Unsubscribe whenever you like.
                                </p>
                            )}
                        </motion.form>
                    )}
                </motion.div>
            </div>
        </div>
    );
};

export default CTA_MissAnything;
