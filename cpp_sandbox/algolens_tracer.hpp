#pragma once
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <sstream>
#include <string>
#include <utility>
#include <vector>

namespace algolens {

struct WatchEntry {
    std::string name;
    std::string value;
};

using PtrList = std::vector<std::pair<std::string, int>>;

class Tracer {
public:
    static Tracer& instance() {
        static Tracer t;
        return t;
    }

    static constexpr int MAX_STEPS = 3000;

    void setVar(const std::string& name, const std::string& val) {
        for (auto& v : currentVars_) {
            if (v.name == name) {
                v.value = val;
                return;
            }
        }
        currentVars_.push_back({name, val});
    }

    template <typename T>
    void watch(const std::string& name, const T& val) {
        std::ostringstream oss;
        oss << val;
        setVar(name, oss.str());
    }

    void addComparisons(int delta) { comparisons_ += delta; }
    void addSwaps(int delta) { swaps_ += delta; }

    void emitArray(int line, const std::vector<int>& arr,
                   const PtrList& ptrs,
                   const std::string& explanation,
                   const std::string& tag = "step",
                   const std::string& warning = "") {
        if (stepCount_ >= MAX_STEPS) {
            std::cout << "{\"type\":\"truncated\",\"totalSteps\":" << stepCount_ << "}" << std::endl;
            std::exit(0);
        }
        if (tag == "compare") comparisons_ += 1;
        if (tag == "swap") swaps_ += 1;

        std::cout << "{\"type\":\"step\",\"stepId\":" << stepCount_++
                  << ",\"line\":" << line
                  << ",\"tag\":\"" << escapeJson(tag) << "\""
                  << ",\"explanation\":\"" << escapeJson(explanation) << "\""
                  << ",\"warning\":\"" << escapeJson(warning) << "\""
                  << ",\"comparisons\":" << comparisons_
                  << ",\"swaps\":" << swaps_
                  << ",\"array\":[";
        for (size_t j = 0; j < arr.size(); ++j) {
            if (j > 0) std::cout << ",";
            std::cout << arr[j];
        }
        std::cout << "],\"pointers\":[";
        for (size_t j = 0; j < ptrs.size(); ++j) {
            if (j > 0) std::cout << ",";
            std::cout << "{\"name\":\"" << escapeJson(ptrs[j].first)
                      << "\",\"index\":" << ptrs[j].second << "}";
        }
        std::cout << "],\"vars\":[";
        for (size_t j = 0; j < currentVars_.size(); ++j) {
            if (j > 0) std::cout << ",";
            std::cout << "{\"name\":\"" << escapeJson(currentVars_[j].name)
                      << "\",\"value\":\"" << escapeJson(currentVars_[j].value) << "\"}";
        }
        std::cout << "]}" << std::endl;
    }

private:
    Tracer() = default;
    int stepCount_ = 0;
    int comparisons_ = 0;
    int swaps_ = 0;
    std::vector<WatchEntry> currentVars_;

    static std::string escapeJson(const std::string& in) {
        std::string out;
        out.reserve(in.size() + 8);
        for (char c : in) {
            switch (c) {
                case '\"': out += "\\\""; break;
                case '\\': out += "\\\\"; break;
                case '\n': out += "\\n"; break;
                case '\r': out += "\\r"; break;
                case '\t': out += "\\t"; break;
                default: out += c; break;
            }
        }
        return out;
    }
};

} // namespace algolens

#define AL_PTRS(...) ::algolens::PtrList{__VA_ARGS__}
#define AL_WATCH(name, val) ::algolens::Tracer::instance().watch((name), (val))
#define AL_STEP(line, arr, ptrs, msg) ::algolens::Tracer::instance().emitArray((line), (arr), (ptrs), (msg), "step")
#define AL_CMP_STEP(line, arr, ptrs, msg) ::algolens::Tracer::instance().emitArray((line), (arr), (ptrs), (msg), "compare")
#define AL_SWAP_STEP(line, arr, ptrs, msg) ::algolens::Tracer::instance().emitArray((line), (arr), (ptrs), (msg), "swap")
#define AL_WARN_STEP(line, arr, ptrs, msg, warn) ::algolens::Tracer::instance().emitArray((line), (arr), (ptrs), (msg), "warning", (warn))
