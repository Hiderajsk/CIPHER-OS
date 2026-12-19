
/**
 * CIPHER OS — Animation Controller
 *
 * Supports:
 * Play, Pause, Next, Previous, Reset.
 * Dynamic animation length.
 * Reliable playback-state synchronization.
 */

export class AnimationController {

    constructor({
        totalSteps,
        onStep,
        onStateChange = () => {},
        interval = 700
    }) {

        if (!Number.isInteger(totalSteps) || totalSteps < 1) {
            throw new RangeError("totalSteps must be positive.");
        }

        this.totalSteps = totalSteps;
        this.onStep = onStep;
        this.onStateChange = onStateChange;
        this.interval = interval;

        this.currentStep = 0;
        this.playing = false;

        this.lastTime = 0;
        this.elapsed = 0;
        this.frameId = null;

        this._tick = this._tick.bind(this);
    }

    getCurrentStep() {
        return this.currentStep;
    }

    getIsPlaying() {
        return this.playing;
    }

    setInterval(interval) {

        if (!Number.isFinite(interval) || interval < 50) {
            throw new RangeError("Invalid animation interval.");
        }

        this.interval = interval;
    }

    setTotalSteps(totalSteps) {

        if (!Number.isInteger(totalSteps) || totalSteps < 1) {
            throw new RangeError("totalSteps must be positive.");
        }

        this.pause();

        this.totalSteps = totalSteps;
        this.currentStep = 0;
        this.elapsed = 0;

        this.onStep?.(0);
    }

    play() {

        if (this.playing) return;

        // Restart automatically after reaching the end.
        if (this.currentStep >= this.totalSteps - 1) {
            this.currentStep = 0;
            this.onStep?.(0);
        }

        this.playing = true;
        this.elapsed = 0;
        this.lastTime = 0;

        this.onStateChange?.(true);

        this.frameId = requestAnimationFrame(this._tick);
    }

    pause() {

        if (!this.playing && this.frameId === null) return;

        this.playing = false;

        if (this.frameId !== null) {
            cancelAnimationFrame(this.frameId);
            this.frameId = null;
        }

        this.lastTime = 0;

        this.onStateChange?.(false);
    }

    next() {

        this.pause();

        if (this.currentStep < this.totalSteps - 1) {

            this.currentStep++;

            this.onStep?.(this.currentStep);
        }
    }

    previous() {

        this.pause();

        if (this.currentStep > 0) {

            this.currentStep--;

            this.onStep?.(this.currentStep);
        }
    }

    reset() {

        this.pause();

        this.currentStep = 0;
        this.elapsed = 0;

        this.onStep?.(0);

        this.onStateChange?.(false);
    }

    _tick(timestamp) {

        if (!this.playing) return;

        if (this.lastTime === 0) {
            this.lastTime = timestamp;
        }

        this.elapsed += timestamp - this.lastTime;
        this.lastTime = timestamp;

        if (this.elapsed >= this.interval) {

            this.elapsed %= this.interval;

            if (this.currentStep < this.totalSteps - 1) {

                this.currentStep++;

                this.onStep?.(this.currentStep);

            } else {

                this.pause();
                return;
            }
        }

        this.frameId = requestAnimationFrame(this._tick);
    }

    destroy() {

        this.pause();

        this.onStep = null;
        this.onStateChange = null;
    }
}
