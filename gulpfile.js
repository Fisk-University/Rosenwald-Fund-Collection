/*
 * Gulp Build File – Rosenwald Fund Collection Theme
 *
 * This file defines the Gulp tasks for compiling SCSS into CSS, applying autoprefixing, generating sourcemaps, and minifying the output. It watches all SCSS files for changes
 * and outputs to `asset/css/style.css` and `style.min.css`.
 *
 * Usage:
 *   gulp sass      --> Compile once
 *   gulp           --> Start watch mode (rebuilds on file save)
 */

const gulp = require('gulp');
const sass = require('gulp-sass')(require('sass'));
const autoprefixer = require('gulp-autoprefixer');
const cleanCSS = require('gulp-clean-css');
const rename = require('gulp-rename');

// Compile SCSS into CSS
// Source maps use Gulp 5's built-in support (replaces gulp-sourcemaps).
gulp.task('sass', function() {
  return gulp.src('./asset/scss/style.scss', { sourcemaps: true })  // entry point
    .pipe(sass().on('error', sass.logError))         // compile Sass
    .pipe(autoprefixer())                            // autoprefix for cross-browser
    .pipe(gulp.dest('./asset/css'))                  // unminified style.css
    .pipe(cleanCSS())                                // minify
    .pipe(rename('style.min.css'))                   // minified version
    .pipe(gulp.dest('./asset/css', { sourcemaps: '.' }));  // style.min.css + map
});

// Watch SCSS files
gulp.task('watch', function() {
  gulp.watch('./asset/scss/**/*.scss', gulp.series('sass'));
});

// Default task
gulp.task('default', gulp.series('sass', 'watch'));
