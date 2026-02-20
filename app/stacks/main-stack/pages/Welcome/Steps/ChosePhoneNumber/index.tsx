import CText from "@/components/CustomTextCom";
import Input from "@/components/TextInput";
import { getThemeColors } from "@/theme";
import { Check, Circle, Phone, X } from "lucide-react-native";
import { ActivityIndicator, View } from "react-native";

type RuleStatus = "valid" | "invalid" | "neutral" | "checking";
type UsernameStatus = "idle" | "checking" | "available" | "taken";

interface Rule {
  label: string;
  check: (value: string, usernameStatus?: UsernameStatus) => RuleStatus;
}

const RuleIndicator = ({ status, label }: { status: RuleStatus; label: string }) => {
  const colors = {
    valid: { icon: "#4ade80", text: "text-green-400", bg: "bg-green-500/20" },
    invalid: { icon: "#f87171", text: "text-red-400", bg: "bg-red-500/20" },
    neutral: { icon: "#9ca3af", text: "text-gray-400", bg: "bg-gray-500/20" },
    checking: { icon: "#fbbf24", text: "text-yellow-400", bg: "bg-yellow-500/20" },
  };

  return (
    <View className="flex-row items-center gap-sm">
      <CText className={`text-right text-sm font-fsalbert-light ${colors[status].text}`}>
        {label}
      </CText>
      <View className={`w-5 h-5 rounded-full items-center justify-center ${colors[status].bg}`}>
        {status === "checking" ? (
          <ActivityIndicator size={10} color={colors[status].icon} />
        ) : status === "valid" ? (
          <Check size={12} color={colors[status].icon} />
        ) : status === "invalid" ? (
          <X size={12} color={colors[status].icon} />
        ) : (
          <Circle size={12} color={colors[status].icon} />
        )}
      </View>
    </View>
  );
};

export default function ChosePhoneNumber({
  phone,
  setPhone,
  is_tester,
  loading = false,
}: {
  phone: string;
  setPhone: (phone: string) => void;
  is_tester: boolean;
  loading?: boolean;
}) {
  const trimmed = phone.trim();

  // Define rules with their check functions
  const rules: Rule[] = [
    {
      label: "يجب ان يكون 11 رقم",
      check: (v) => {
        if (!v) return "neutral";
        return v.length === 11 ? "valid" : "invalid";
      },
    },
    {
      label: "يبدأ ب07",
      check: (v) => {
        if (!v) return "neutral";
        return /^07\d{9}$/.test(v) ? "valid" : "invalid";
      },
    },
  ];
  
  return (
    <View className="flex-1 justify-end">
      <CText className="text-white text-center mx-xl text-3xl font-fsalbert-bold">
        ادخل رقم الهاتف {is_tester && "( ختياري )"}
      </CText>
      <View className="mx-xl">
        <Input
          placeholder="07xxxxxxxxx"
          value={phone}
          onChangeText={(text) => setPhone(text.replace(/[^0-9]/g, "").slice(0, 11))}
          inputMode="numeric"
          keyboardType="phone-pad"
          editable={!loading}
          rightIcon={<Phone size={24} color={getThemeColors().text.primary} />}
          leftIcon={
            <CText
              className={`text-sm ${
                phone.length === 11 ? "text-green-400" : "text-gray-300"
              }`}
            >
              {phone.length}/11
            </CText>
          }
        />
      </View>

      <View className="items-end justify-center gap-sm mx-xl mt-lg">
        {rules.map((rule, index) => (
          <RuleIndicator
            key={index}
            status={rule.check(trimmed)}
            label={rule.label}
          />
        ))}
      </View>
    </View>
  );
}