/* C QUEST course content. Question types:
   mc (multiple choice), out (type the output), fill (fill the blank),
   order (arrange lines), bug (tap the buggy line). */
const c = String.raw;
const UNITS = [
{ id: 'hello', glyph: '#include', gs: 11, title: 'Hello, C', sub: 'Your first program: main, printf and semicolons.',
  cards: [
    { h: 'Every C program starts at main', p: 'The computer begins running your program at <code>main</code>. The line <code>#include &lt;stdio.h&gt;</code> brings in the tools for printing. Each statement ends with a semicolon <code>;</code>.',
      code: c`#include <stdio.h>

int main(void) {
    printf("Hello, C!\n");
    return 0;
}` },
    { h: 'Printing and returning', p: '<code>printf</code> prints text to the screen. <code>\\n</code> starts a new line. <code>return 0;</code> tells the operating system: "everything went fine".',
      code: c`printf("Hi");   // prints Hi
printf("%d", 2 + 3);   // prints 5` } ],
  qs: [
    { t: 'mc', q: 'Where does a C program start running?', o: ['The first function in the file', 'The main function', 'The printf call', 'The #include line'], a: 1, why: 'Execution always begins at <code>main</code>, wherever it sits in the file.' },
    { t: 'out', q: 'What does this print?', code: c`printf("%d", 2 + 3);`, a: '5', why: '<code>%d</code> prints an integer, and 2 + 3 is 5.' },
    { t: 'out', q: 'What does this print?', code: c`printf("A");
printf("B");`, a: 'AB', why: 'Without <code>\\n</code>, the output stays on the same line: AB.' },
    { t: 'fill', q: 'Fill in the blank so the program ends successfully.', code: c`int main(void) {
    printf("Hi!");
    return ___;
}`, a: '0', why: 'Returning 0 from <code>main</code> means success.' },
    { t: 'bug', q: 'Tap the line with the bug.', code: c`#include <stdio.h>
int main(void) {
    printf("Hello")
    return 0;
}`, a: 2, why: 'The <code>printf</code> statement is missing its semicolon. C needs <code>;</code> after every statement.' } ] },

{ id: 'vars', glyph: 'int x', gs: 14, title: 'Variables & Types', sub: 'Store numbers, decimals and letters.',
  cards: [
    { h: 'A variable is a named box', p: 'You must say what <b>type</b> of value the box holds: <code>int</code> for whole numbers, <code>float</code> and <code>double</code> for decimals, <code>char</code> for one character.',
      code: c`int age = 25;
float pi = 3.14f;
double big = 2.71828;
char grade = 'A';` },
    { h: 'Format specifiers', p: 'To print a variable, <code>printf</code> needs a placeholder: <code>%d</code> int, <code>%f</code> float or double, <code>%c</code> char, <code>%s</code> string.',
      code: c`printf("%d years, grade %c", age, grade);` } ],
  qs: [
    { t: 'mc', q: 'Which type holds a single character like <code>\'A\'</code>?', o: ['int', 'char', 'float', 'string'], a: 1, why: '<code>char</code> stores one character. C has no built-in <code>string</code> type.' },
    { t: 'mc', q: 'Which placeholder prints an <code>int</code>?', o: ['%c', '%f', '%d', '%s'], a: 2, why: '<code>%d</code> means "decimal integer".' },
    { t: 'out', q: 'What does this print?', code: c`int x = 7;
x = x + 3;
printf("%d", x);`, a: '10', why: 'x starts at 7, then becomes 7 + 3 = 10.' },
    { t: 'fill', q: 'Which type fits a price like 9.99?', code: c`___ price = 9.99;`, a: 'double', alt: ['float'], why: '<code>float</code> or <code>double</code> hold decimals. <code>double</code> is the default choice for decimal literals.' },
    { t: 'bug', q: 'Tap the line with the bug.', code: c`int count = 5;
char letter = "A";
float f = 1.5f;
printf("%d", count);`, a: 1, why: 'Double quotes make a string. A single char needs single quotes: <code>\'A\'</code>.' } ] },

{ id: 'ops', glyph: '+ - %', gs: 14, title: 'Operators', sub: 'Arithmetic, remainders and logic.',
  cards: [
    { h: 'Math, with a catch', p: 'C has <code>+ - * / %</code>. When both sides are integers, <code>/</code> throws away the decimals. <code>%</code> gives the remainder.',
      code: c`7 / 2     // 3  (integer division)
7 % 2     // 1  (remainder)
7 / 2.0   // 3.5` },
    { h: 'Shortcuts and comparisons', p: '<code>x += 3</code> means <code>x = x + 3</code>. Compare with <code>==</code>, <code>!=</code>, <code>&lt;</code>, <code>&gt;</code>. Combine with <code>&amp;&amp;</code> (and), <code>||</code> (or), <code>!</code> (not). True is 1, false is 0.',
      code: c`int a = 4;
a += 3;        // 7
(a > 5) && (a < 10)   // 1 (true)` } ],
  qs: [
    { t: 'out', q: 'What does this print?', code: c`printf("%d", 7 / 2);`, a: '3', why: 'Both numbers are integers, so the result is 3 (the .5 is dropped).' },
    { t: 'out', q: 'What does this print?', code: c`printf("%d", 17 % 5);`, a: '2', why: '17 = 3 × 5 + 2, so the remainder is 2.' },
    { t: 'out', q: 'What does this print?', code: c`int a = 4;
a += 3;
a *= 2;
printf("%d", a);`, a: '14', why: '4 → 7 after <code>+= 3</code>, then 7 × 2 = 14.' },
    { t: 'mc', q: 'Which expression asks "is a equal to b"?', o: ['a = b', 'a == b', 'a => b', 'a === b'], a: 1, why: '<code>=</code> assigns, <code>==</code> compares. C has no <code>===</code>.' },
    { t: 'mc', q: 'What is the value of <code>(5 &gt; 3) &amp;&amp; (2 &gt; 4)</code>?', o: ['1', '0', '5', 'Compile error'], a: 1, why: '5 &gt; 3 is true, but 2 &gt; 4 is false. True and false is false, which is 0.' } ] },

{ id: 'if', glyph: 'if ()', gs: 14, title: 'Decisions', sub: 'if, else, switch and the ternary operator.',
  cards: [
    { h: 'Choose a path', p: '<code>if</code> runs code when a condition is true; <code>else</code> runs when it is not. <b>Careful:</b> <code>=</code> assigns, <code>==</code> compares.',
      code: c`if (score >= 50) {
    printf("Pass");
} else {
    printf("Fail");
}` },
    { h: 'switch and ternary', p: '<code>switch</code> jumps to a matching <code>case</code> and keeps running until it hits <code>break</code> (this is called fall-through). The ternary <code>cond ? a : b</code> is a one-line if/else.',
      code: c`int max = (a > b) ? a : b;

switch (day) {
    case 1: printf("Mon"); break;
    default: printf("Other");
}` } ],
  qs: [
    { t: 'out', q: 'What does this print?', code: c`int n = 10;
if (n > 5) printf("big");
else printf("small");`, a: 'big', why: '10 &gt; 5 is true, so the <code>if</code> branch runs.' },
    { t: 'bug', q: 'Tap the line with the bug.', code: c`int x = 3;
if (x = 5) {
    printf("five");
}`, a: 1, why: '<code>x = 5</code> <b>assigns</b> 5 and is always true. You meant <code>x == 5</code>.' },
    { t: 'out', q: 'Careful with fall-through! What does this print?', code: c`int d = 2;
switch (d) {
    case 1: printf("A");
    case 2: printf("B");
    case 3: printf("C"); break;
    default: printf("D");
}`, a: 'BC', why: 'It jumps to <code>case 2</code>, prints B, falls into <code>case 3</code>, prints C, then <code>break</code> stops it.' },
    { t: 'fill', q: 'Complete the ternary operator.', code: c`int m = (a > b) ___ a : b;`, a: '?', why: 'The pattern is <code>condition ? valueIfTrue : valueIfFalse</code>.' },
    { t: 'order', q: 'Put these lines in order.', lines: ['if (score >= 50) {', '    printf("Pass");', '} else {', '    printf("Fail");', '}'], why: 'The condition opens the <code>if</code>, then comes the true branch, then <code>else</code> with the false branch.' } ] },

{ id: 'loops', glyph: 'for', gs: 17, title: 'Loops', sub: 'Repeat work with for, while and do-while.',
  cards: [
    { h: 'for: when you know how many', p: '<code>for (start; keep going while; after each round)</code>. This one counts 0, 1, 2.',
      code: c`for (int i = 0; i < 3; i++) {
    printf("%d", i);   // 012
}` },
    { h: 'while, do-while, break, continue', p: '<code>while</code> checks first. <code>do-while</code> runs the body <b>at least once</b>, then checks. <code>break</code> leaves the loop; <code>continue</code> skips to the next round.',
      code: c`int n = 0;
while (n < 3) n++;

do { printf("x"); } while (0);` } ],
  qs: [
    { t: 'out', q: 'What does this print?', code: c`for (int i = 0; i < 3; i++)
    printf("%d", i);`, a: '012', why: 'i takes the values 0, 1, 2. It stops when i reaches 3.' },
    { t: 'out', q: 'What does this print?', code: c`int n = 0;
while (n < 3) n++;
printf("%d", n);`, a: '3', why: 'The loop adds 1 until n is 3, then the condition fails.' },
    { t: 'out', q: 'What does this print?', code: c`int i = 10;
do {
    printf("x");
} while (i < 5);`, a: 'x', why: 'A do-while runs its body once <i>before</i> checking the condition.' },
    { t: 'out', q: 'What does this print?', code: c`for (int i = 1; i <= 5; i++) {
    if (i == 3) continue;
    printf("%d", i);
}`, a: '1245', why: '<code>continue</code> skips the print when i is 3.' },
    { t: 'bug', q: 'This loop never ends. Tap the buggy line.', code: c`int total = 0;
for (int i = 1; i <= 5; i--) {
    total += i;
}`, a: 1, why: '<code>i--</code> makes i smaller, so <code>i &lt;= 5</code> stays true forever. It should be <code>i++</code>.' } ] },

{ id: 'arr', glyph: '[ ]', gs: 22, title: 'Arrays & Strings', sub: 'Lists of values and the secret null byte.',
  cards: [
    { h: 'Arrays start at zero', p: 'An array stores several values of the same type. The first item is <code>a[0]</code>. Reading outside the array is <b>undefined behaviour</b>: C will not warn you.',
      code: c`int a[3] = {10, 20, 30};
a[0]   // 10
a[2]   // 30
a[3]   // out of bounds!` },
    { h: 'Strings are char arrays', p: 'A string is an array of <code>char</code> that ends with a hidden <code>\'\\0\'</code> byte. So <code>"Hi"</code> uses 3 bytes. <code>strlen</code> (from <code>&lt;string.h&gt;</code>) counts the characters before the <code>\'\\0\'</code>.',
      code: c`char s[] = "Hi";   // 'H' 'i' '\0'
strlen(s)          // 2` } ],
  qs: [
    { t: 'out', q: 'What does this print?', code: c`int a[4] = {5, 8, 2, 9};
printf("%d", a[2]);`, a: '2', why: 'Index 0 is 5, index 1 is 8, index 2 is 2.' },
    { t: 'mc', q: 'How many bytes does <code>char s[] = "Hi";</code> occupy?', o: ['2', '3', '4', '1'], a: 1, why: 'H, i and the hidden <code>\'\\0\'</code> terminator: 3 bytes.' },
    { t: 'out', q: 'What does this print?', code: c`printf("%d", (int)strlen("code"));`, a: '4', why: '<code>strlen</code> counts the letters c, o, d, e. It does not count the <code>\'\\0\'</code>.' },
    { t: 'fill', q: 'Set the <b>last</b> element of a 5-element array.', code: c`int nums[5];
nums[___] = 1;`, a: '4', why: 'Valid indexes are 0 to 4. The last is length minus one.' },
    { t: 'bug', q: 'Tap the line that reads past the array.', code: c`int a[3] = {1, 2, 3};
for (int i = 0; i <= 3; i++) {
    printf("%d", a[i]);
}`, a: 1, why: '<code>i &lt;= 3</code> reaches <code>a[3]</code>, which does not exist. Use <code>i &lt; 3</code>.' } ] },

{ id: 'func', glyph: 'f()', gs: 22, title: 'Functions', sub: 'Reusable code, return values and recursion.',
  cards: [
    { h: 'Anatomy of a function', p: 'Return type, name, parameters, body. A function with return type <code>void</code> returns nothing. A <i>prototype</i> declares a function before its definition.',
      code: c`int add(int a, int b) {
    return a + b;
}

printf("%d", add(2, 3));   // 5` },
    { h: 'Pass by value, and recursion', p: 'C passes <b>copies</b> of arguments, so changing a parameter does not change the caller\'s variable. A function can also call itself: that is recursion, and it needs a base case.',
      code: c`int fact(int n) {
    if (n <= 1) return 1;   // base case
    return n * fact(n - 1);
}` } ],
  qs: [
    { t: 'out', q: 'What does this print?', code: c`int sq(int x) { return x * x; }

printf("%d", sq(4));`, a: '16', why: '4 × 4 = 16.' },
    { t: 'mc', q: 'What does a function with return type <code>void</code> return?', o: ['0', 'Nothing', 'NULL', 'An empty string'], a: 1, why: '<code>void</code> means "no value".' },
    { t: 'out', q: 'Think about copies! What does this print?', code: c`void bump(int n) { n = n + 1; }

int a = 5;
bump(a);
printf("%d", a);`, a: '5', why: '<code>bump</code> changes its own copy of a. The original stays 5. (Pointers fix this, coming up.)' },
    { t: 'out', q: 'What does this print?', code: c`int f(int n) {
    if (n <= 1) return 1;
    return n * f(n - 1);
}
printf("%d", f(4));`, a: '24', why: 'f(4) = 4 × 3 × 2 × 1 = 24.' },
    { t: 'order', q: 'Build the function in order.', lines: ['int add(int a, int b) {', '    int sum = a + b;', '    return sum;', '}'], why: 'Header first, compute the result, return it, close the brace.' } ] },

{ id: 'ptr', glyph: '*p', gs: 22, title: 'Pointers', sub: 'Addresses, dereferencing and pointer arithmetic.',
  cards: [
    { h: 'A pointer stores an address', p: '<code>&amp;x</code> means "the address of x". <code>int *p</code> is a pointer to an int. <code>*p</code> follows the pointer to the value.',
      code: c`int x = 10;
int *p = &x;
*p = 20;        // x is now 20` },
    { h: 'Pointers unlock a lot', p: 'Pass a pointer so a function can change the caller\'s variable. An array name acts like a pointer to its first item, and <code>p + 1</code> moves to the next element. Always initialise pointers: use <code>NULL</code> if you have nothing yet.',
      code: c`void swap(int *a, int *b) {
    int t = *a;
    *a = *b;
    *b = t;
}
int arr[3] = {4, 5, 6};
*(arr + 2)    // 6` } ],
  qs: [
    { t: 'mc', q: 'What does <code>&amp;x</code> give you?', o: ['The value of x', 'The address of x', 'x squared', 'A copy of x'], a: 1, why: '<code>&amp;</code> is the address-of operator.' },
    { t: 'out', q: 'What does this print?', code: c`int x = 10;
int *p = &x;
*p = 25;
printf("%d", x);`, a: '25', why: '<code>*p = 25</code> writes through the pointer, so x itself changes.' },
    { t: 'out', q: 'What does this print?', code: c`int a[3] = {4, 5, 6};
int *p = a;
printf("%d", *(p + 2));`, a: '6', why: '<code>p + 2</code> points at the third element, which is 6.' },
    { t: 'fill', q: 'Finish the swap function.', code: c`void swap(int *a, int *b) {
    int t = *a;
    *a = ___;
    *b = t;
}`, a: '*b', why: 'Copy the value that <code>b</code> points to into the place <code>a</code> points to.' },
    { t: 'bug', q: 'Tap the dangerous line.', code: c`int *p;
*p = 7;
printf("%d", *p);`, a: 1, why: '<code>p</code> was never set to point anywhere, so writing through it is undefined behaviour (often a crash).' } ] },

{ id: 'struct', glyph: 'struct', gs: 13, title: 'Structs & Memory', sub: 'Group data together and manage the heap.',
  cards: [
    { h: 'Structs bundle fields', p: 'A <code>struct</code> groups related variables. Use <code>.</code> to reach a field, or <code>-&gt;</code> when you have a pointer to the struct.',
      code: c`struct Point { int x; int y; };

struct Point p = {3, 4};
printf("%d", p.x);       // 3
struct Point *q = &p;
printf("%d", q->y);      // 4` },
    { h: 'The heap: malloc and free', p: '<code>malloc</code> asks for memory at run time; you must give it back with <code>free</code>, or you get a <b>memory leak</b>. Always check for <code>NULL</code>.',
      code: c`int *a = malloc(3 * sizeof(int));
if (a == NULL) return 1;
a[0] = 42;
free(a);` } ],
  qs: [
    { t: 'out', q: 'What does this print?', code: c`struct P { int x; int y; };
struct P p = {3, 4};
printf("%d", p.x + p.y);`, a: '7', why: '3 + 4 = 7.' },
    { t: 'fill', q: 'Access a field through a pointer.', code: c`struct P *q = &p;
printf("%d", q___x);`, a: '->', why: 'With a pointer to a struct, use the arrow <code>-&gt;</code>.' },
    { t: 'mc', q: 'Which line allocates room for 10 ints on the heap?', o: ['malloc(10)', 'malloc(10 * sizeof(int))', 'int a[10]', 'free(10)'], a: 1, why: '<code>malloc</code> takes a size in <b>bytes</b>, so multiply by <code>sizeof(int)</code>.' },
    { t: 'mc', q: 'What happens if you never call <code>free</code> on memory you allocated?', o: ['Nothing, ever', 'A memory leak', 'The compiler stops you', 'The array gets bigger'], a: 1, why: 'The memory stays reserved until the program ends. In a long-running program that is a leak.' },
    { t: 'order', q: 'Put the safe allocation in order.', lines: ['int *a = malloc(3 * sizeof(int));', 'if (a == NULL) return 1;', 'a[0] = 42;', 'free(a);'], why: 'Allocate, check it worked, use it, then free it.' } ] },

{ id: 'pro', glyph: '<< &', gs: 14, title: 'Pro Toolkit', sub: 'Bits, macros, files and undefined behaviour.',
  cards: [
    { h: 'Bit tricks', p: '<code>&amp;</code> and, <code>|</code> or, <code>^</code> xor, <code>~</code> not, <code>&lt;&lt;</code> shift left, <code>&gt;&gt;</code> shift right. Shifting left by n multiplies by 2<sup>n</sup>.',
      code: c`6 & 3     // 110 & 011 = 010 = 2
1 << 4    // 16
5 ^ 1     // 101 ^ 001 = 100 = 4` },
    { h: 'Macros, files, and the danger zone', p: 'Macros are text substitution, so add parentheses! Files use <code>fopen</code>, <code>fprintf</code>, <code>fclose</code>. And remember: reading past an array, using uninitialised data or signed overflow is <b>undefined behaviour</b>. Compile with <code>gcc -Wall -Wextra -g</code> to catch problems early.',
      code: c`#define SQUARE(x) ((x) * (x))

FILE *f = fopen("log.txt", "w");
fprintf(f, "hello");
fclose(f);` } ],
  qs: [
    { t: 'out', q: 'What does this print?', code: c`printf("%d", 6 & 3);`, a: '2', why: '110 AND 011 = 010, which is 2.' },
    { t: 'out', q: 'What does this print?', code: c`printf("%d", 1 << 4);`, a: '16', why: 'Shifting 1 left by 4 gives 2<sup>4</sup> = 16.' },
    { t: 'out', q: 'A famous macro trap. What does this print?', code: c`#define SQUARE(x) x * x

printf("%d", SQUARE(2 + 1));`, a: '5', why: 'The macro pastes text: <code>2 + 1 * 2 + 1</code> = 5, not 9. Write <code>((x) * (x))</code>.' },
    { t: 'mc', q: 'Which call opens <code>data.txt</code> for reading?', o: ['fopen("data.txt", "r")', 'fopen("data.txt", "w")', 'open("data.txt")', 'fread("data.txt")'], a: 0, why: 'Mode <code>"r"</code> is read, <code>"w"</code> is write (and wipes the file).' },
    { t: 'mc', q: 'Which of these is <b>undefined behaviour</b>?', o: ['Dividing two ints', 'Using the % operator', 'Reading past the end of an array', 'Calling a function twice'], a: 2, why: 'Out-of-bounds access can crash, corrupt memory or appear to work. The compiler makes no promises.' } ] },
];

/* ---------- Code Lab challenges: your program must print the expected output ---------- */
const LAB = [
{ id: 'hello', title: 'Hello, World', xp: 20, desc: 'Write a program that prints <code>Hello, World!</code> followed by a new line.', expected: 'Hello, World!',
  hints: ['Use <code>printf</code> and put your text inside double quotes.', 'Do not forget the semicolon, and the <code>\\n</code> for a new line.'],
  starter: c`#include <stdio.h>

int main(void) {
    // Print: Hello, World!

    return 0;
}`,
  solution: c`#include <stdio.h>

int main(void) {
    printf("Hello, World!\n");
    return 0;
}` },
{ id: 'sum', title: 'Sum 1 to 10', xp: 25, desc: 'Add up the numbers from 1 to 10 with a loop, then print only the total.', expected: '55',
  hints: ['Make an <code>int total = 0;</code> before the loop.', 'Inside <code>for (int i = 1; i &lt;= 10; i++)</code> do <code>total += i;</code>'],
  starter: c`#include <stdio.h>

int main(void) {
    int total = 0;
    // loop from 1 to 10 and add each number to total

    printf("%d\n", total);
    return 0;
}`,
  solution: c`#include <stdio.h>

int main(void) {
    int total = 0;
    for (int i = 1; i <= 10; i++) {
        total += i;
    }
    printf("%d\n", total);
    return 0;
}` },
{ id: 'evens', title: 'Even numbers', xp: 25, desc: 'Print the even numbers from 2 to 10 on one line, separated by spaces.', expected: '2 4 6 8 10',
  hints: ['Start at 2 and step by 2: <code>i += 2</code>.', 'Print each number with <code>printf("%d ", i);</code>'],
  starter: c`#include <stdio.h>

int main(void) {
    // print 2 4 6 8 10

    printf("\n");
    return 0;
}`,
  solution: c`#include <stdio.h>

int main(void) {
    for (int i = 2; i <= 10; i += 2) {
        printf("%d ", i);
    }
    printf("\n");
    return 0;
}` },
{ id: 'fizz', title: 'FizzBuzz', xp: 35, desc: 'For 1 to 15, print one item per line: <code>Fizz</code> for multiples of 3, <code>Buzz</code> for multiples of 5, <code>FizzBuzz</code> for both, otherwise the number.',
  expected: '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz',
  hints: ['Use <code>i % 3 == 0</code> to test for multiples of 3.', 'Check the "both" case (<code>i % 15 == 0</code>) <b>first</b>, then 3, then 5.'],
  starter: c`#include <stdio.h>

int main(void) {
    for (int i = 1; i <= 15; i++) {
        // your if / else if chain here
    }
    return 0;
}`,
  solution: c`#include <stdio.h>

int main(void) {
    for (int i = 1; i <= 15; i++) {
        if (i % 15 == 0) printf("FizzBuzz\n");
        else if (i % 3 == 0) printf("Fizz\n");
        else if (i % 5 == 0) printf("Buzz\n");
        else printf("%d\n", i);
    }
    return 0;
}` },
{ id: 'fact', title: 'Factorial function', xp: 35, desc: 'Finish <code>fact(n)</code> so it returns n factorial. For example, 5! = 5 × 4 × 3 × 2 × 1 = 120.', expected: '120',
  hints: ['A loop that multiplies a result by every number from 1 to n works.', 'Or use recursion: <code>if (n &lt;= 1) return 1; return n * fact(n - 1);</code>'],
  starter: c`#include <stdio.h>

int fact(int n) {
    // TODO: return n!
    return 0;
}

int main(void) {
    printf("%d\n", fact(5));
    return 0;
}`,
  solution: c`#include <stdio.h>

int fact(int n) {
    if (n <= 1) return 1;
    return n * fact(n - 1);
}

int main(void) {
    printf("%d\n", fact(5));
    return 0;
}` },
{ id: 'max', title: 'Largest in an array', xp: 35, desc: 'Find and print the largest number in the array.', expected: '9',
  hints: ['Start with <code>int max = nums[0];</code>', 'Loop through the rest. If <code>nums[i] &gt; max</code>, update <code>max</code>.'],
  starter: c`#include <stdio.h>

int main(void) {
    int nums[] = {3, 9, 2, 7, 5};
    int n = sizeof(nums) / sizeof(nums[0]);
    // find the largest value

    return 0;
}`,
  solution: c`#include <stdio.h>

int main(void) {
    int nums[] = {3, 9, 2, 7, 5};
    int n = sizeof(nums) / sizeof(nums[0]);
    int max = nums[0];
    for (int i = 1; i < n; i++) {
        if (nums[i] > max) max = nums[i];
    }
    printf("%d\n", max);
    return 0;
}` },
{ id: 'rev', title: 'Reverse a string', xp: 40, desc: 'Print the string <code>"stressed"</code> backwards.', expected: 'desserts',
  hints: ['Get the length with <code>strlen(s)</code>.', 'Loop from <code>len - 1</code> down to 0 and print <code>s[i]</code> with <code>putchar</code> or <code>%c</code>.'],
  starter: c`#include <stdio.h>
#include <string.h>

int main(void) {
    char s[] = "stressed";
    // print it backwards

    printf("\n");
    return 0;
}`,
  solution: c`#include <stdio.h>
#include <string.h>

int main(void) {
    char s[] = "stressed";
    for (int i = strlen(s) - 1; i >= 0; i--) {
        putchar(s[i]);
    }
    printf("\n");
    return 0;
}` },
{ id: 'vowels', title: 'Count the vowels', xp: 40, desc: 'Count the vowels (a, e, i, o, u) in <code>"programming language"</code> and print the count.', expected: '7',
  hints: ['A string ends at <code>\'\\0\'</code>. Loop while <code>text[i] != \'\\0\'</code>.', 'Test each letter with <code>c == \'a\' || c == \'e\' || …</code>'],
  starter: c`#include <stdio.h>

int main(void) {
    char *text = "programming language";
    int count = 0;
    // loop over every character

    printf("%d\n", count);
    return 0;
}`,
  solution: c`#include <stdio.h>

int main(void) {
    char *text = "programming language";
    int count = 0;
    for (int i = 0; text[i] != '\0'; i++) {
        char c = text[i];
        if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') count++;
    }
    printf("%d\n", count);
    return 0;
}` },
{ id: 'primes', title: 'Prime numbers', xp: 45, desc: 'Print all prime numbers up to 30 on one line, separated by spaces.', expected: '2 3 5 7 11 13 17 19 23 29',
  hints: ['A number n is prime if no number from 2 to n-1 divides it evenly.', 'Use a helper function <code>int is_prime(int n)</code> that returns 1 or 0.'],
  starter: c`#include <stdio.h>

int is_prime(int n) {
    // TODO: return 1 if n is prime, otherwise 0
    return 0;
}

int main(void) {
    for (int i = 2; i <= 30; i++) {
        if (is_prime(i)) printf("%d ", i);
    }
    printf("\n");
    return 0;
}`,
  solution: c`#include <stdio.h>

int is_prime(int n) {
    if (n < 2) return 0;
    for (int d = 2; d < n; d++) {
        if (n % d == 0) return 0;
    }
    return 1;
}

int main(void) {
    for (int i = 2; i <= 30; i++) {
        if (is_prime(i)) printf("%d ", i);
    }
    printf("\n");
    return 0;
}` },
{ id: 'swap', title: 'Swap with pointers', xp: 45, desc: 'Finish <code>swap</code> so it really swaps the caller\'s two variables.', expected: 'x=2 y=1',
  hints: ['The parameters are pointers: read and write with <code>*a</code> and <code>*b</code>.', 'Save <code>*a</code> in a temporary variable first.'],
  starter: c`#include <stdio.h>

void swap(int *a, int *b) {
    // TODO
}

int main(void) {
    int x = 1, y = 2;
    swap(&x, &y);
    printf("x=%d y=%d\n", x, y);
    return 0;
}`,
  solution: c`#include <stdio.h>

void swap(int *a, int *b) {
    int t = *a;
    *a = *b;
    *b = t;
}

int main(void) {
    int x = 1, y = 2;
    swap(&x, &y);
    printf("x=%d y=%d\n", x, y);
    return 0;
}` },
{ id: 'fib', title: 'Fibonacci', xp: 45, desc: 'Print the first 10 Fibonacci numbers on one line, separated by spaces. Each number is the sum of the two before it.', expected: '0 1 1 2 3 5 8 13 21 34',
  hints: ['Keep two variables, <code>a = 0</code> and <code>b = 1</code>.', 'Each round: print a, compute <code>next = a + b</code>, then shift: <code>a = b; b = next;</code>'],
  starter: c`#include <stdio.h>

int main(void) {
    int a = 0, b = 1;
    // print 10 numbers

    printf("\n");
    return 0;
}`,
  solution: c`#include <stdio.h>

int main(void) {
    int a = 0, b = 1;
    for (int i = 0; i < 10; i++) {
        printf("%d ", a);
        int next = a + b;
        a = b;
        b = next;
    }
    printf("\n");
    return 0;
}` },
{ id: 'heap', title: 'Squares on the heap', xp: 60, desc: 'Allocate room for 5 ints with <code>malloc</code>, store the squares 0, 1, 4, 9, 16, print their <b>sum</b>, and <code>free</code> the memory. A memory leak means the challenge is not complete!', expected: '30', noLeak: true,
  hints: ['<code>int *a = malloc(5 * sizeof(int));</code> then use <code>a[i]</code> like an array.', 'Call <code>free(a);</code> after you are done with it.'],
  starter: c`#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = malloc(5 * sizeof(int));
    // fill a[i] with i * i, add them up, print the sum

    // don't forget to free!
    return 0;
}`,
  solution: c`#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = malloc(5 * sizeof(int));
    int sum = 0;
    for (int i = 0; i < 5; i++) {
        a[i] = i * i;
        sum += a[i];
    }
    printf("%d\n", sum);
    free(a);
    return 0;
}` },
];
const PLAY = c`#include <stdio.h>

int main(void) {
    // Try anything! Change the numbers, add loops, break things.
    for (int i = 1; i <= 5; i++) {
        printf("%d squared is %d\n", i, i * i);
    }
    return 0;
}`;
